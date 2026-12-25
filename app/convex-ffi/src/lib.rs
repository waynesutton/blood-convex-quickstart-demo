//! ALPHA / UNOFFICIAL — NOT FOR PRODUCTION USE.
//! Thin C ABI wrapper around the published `convex` Rust crate (`convex-rs`)
//! so Blood programs can call Convex queries, mutations, actions, and realtime
//! WebSocket subscriptions via `extern service`.

use std::cell::RefCell;
use std::collections::{BTreeMap, HashMap};
use std::slice;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

use convex::{ConvexClient, FunctionResult, QuerySubscription, Value};
use futures::StreamExt;
use tokio::runtime::Runtime;

const VERSION_STR: &str = "convex-ffi 0.1.0 (convex-rs 0.11.1) [alpha/unofficial]";

static RUNTIME: OnceLock<Runtime> = OnceLock::new();
static NEXT_ID: AtomicU64 = AtomicU64::new(1);
static CLIENTS: OnceLock<Mutex<HashMap<u64, ConvexClient>>> = OnceLock::new();
static SUBS: OnceLock<Mutex<HashMap<u64, QuerySubscription>>> = OnceLock::new();

thread_local! {
    static LAST_ERROR: RefCell<String> = const { RefCell::new(String::new()) };
}

fn runtime() -> &'static Runtime {
    RUNTIME.get_or_init(|| {
        tokio::runtime::Builder::new_multi_thread()
            .enable_all()
            .build()
            .expect("failed to build tokio runtime")
    })
}

fn clients() -> &'static Mutex<HashMap<u64, ConvexClient>> {
    CLIENTS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn subs() -> &'static Mutex<HashMap<u64, QuerySubscription>> {
    SUBS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn set_last_error(msg: impl Into<String>) {
    LAST_ERROR.with(|cell| {
        *cell.borrow_mut() = msg.into();
    });
}

fn clear_last_error() {
    LAST_ERROR.with(|cell| {
        cell.borrow_mut().clear();
    });
}

unsafe fn read_str(ptr: *const u8, len: usize) -> Result<String, String> {
    if len == 0 {
        return Ok(String::new());
    }
    if ptr.is_null() {
        return Err("null input pointer".to_string());
    }
    let bytes = slice::from_raw_parts(ptr, len);
    std::str::from_utf8(bytes)
        .map(|s| s.to_string())
        .map_err(|e| format!("invalid utf-8: {e}"))
}

unsafe fn write_out(data: &[u8], out_ptr: *mut u8, out_len: usize) -> i64 {
    if data.is_empty() {
        return 0;
    }
    if out_ptr.is_null() {
        set_last_error("null output buffer");
        return -2;
    }
    if data.len() > out_len {
        set_last_error(format!(
            "output buffer too small: need {} bytes, got {}",
            data.len(),
            out_len
        ));
        return -(data.len() as i64);
    }
    let out = slice::from_raw_parts_mut(out_ptr, out_len);
    out[..data.len()].copy_from_slice(data);
    data.len() as i64
}

fn json_to_convex_value(v: serde_json::Value) -> Value {
    match v {
        serde_json::Value::Null => Value::Null,
        serde_json::Value::Bool(b) => Value::Boolean(b),
        serde_json::Value::Number(n) => {
            if let Some(f) = n.as_f64() {
                Value::Float64(f)
            } else {
                Value::Float64(0.0)
            }
        }
        serde_json::Value::String(s) => Value::String(s),
        serde_json::Value::Array(arr) => {
            Value::Array(arr.into_iter().map(json_to_convex_value).collect())
        }
        serde_json::Value::Object(map) => {
            let mut out = BTreeMap::new();
            for (k, val) in map {
                out.insert(k, json_to_convex_value(val));
            }
            Value::Object(out)
        }
    }
}

fn convex_value_to_json(v: Value) -> serde_json::Value {
    match v {
        Value::Null => serde_json::Value::Null,
        Value::Int64(i) => serde_json::Value::Number(i.into()),
        Value::Float64(f) => serde_json::Number::from_f64(f)
            .map(serde_json::Value::Number)
            .unwrap_or(serde_json::Value::Null),
        Value::Boolean(b) => serde_json::Value::Bool(b),
        Value::String(s) => serde_json::Value::String(s),
        Value::Bytes(bytes) => serde_json::Value::Array(
            bytes
                .into_iter()
                .map(|b| serde_json::Value::Number(b.into()))
                .collect(),
        ),
        Value::Array(arr) => {
            serde_json::Value::Array(arr.into_iter().map(convex_value_to_json).collect())
        }
        Value::Object(map) => {
            let mut obj = serde_json::Map::new();
            for (k, val) in map {
                obj.insert(k, convex_value_to_json(val));
            }
            serde_json::Value::Object(obj)
        }
    }
}

fn parse_args_json(args_json: &str) -> Result<BTreeMap<String, Value>, String> {
    let trimmed = args_json.trim();
    if trimmed.is_empty() {
        return Ok(BTreeMap::new());
    }
    let parsed: serde_json::Value =
        serde_json::from_str(trimmed).map_err(|e| format!("invalid args json: {e}"))?;
    match parsed {
        serde_json::Value::Object(map) => {
            let mut out = BTreeMap::new();
            for (k, v) in map {
                out.insert(k, json_to_convex_value(v));
            }
            Ok(out)
        }
        _ => Err("args json must be an object".to_string()),
    }
}

fn format_function_result(res: FunctionResult) -> String {
    match res {
        FunctionResult::Value(val) => serde_json::json!({
            "status": "success",
            "value": convex_value_to_json(val),
        })
        .to_string(),
        FunctionResult::ErrorMessage(msg) => serde_json::json!({
            "status": "error",
            "errorMessage": msg,
        })
        .to_string(),
        FunctionResult::ConvexError(err) => serde_json::json!({
            "status": "error",
            "errorMessage": err.message,
            "errorData": convex_value_to_json(err.data),
        })
        .to_string(),
    }
}

/// Writes the wrapper version banner into `out`. Returns bytes written or <0 on error.
#[no_mangle]
pub unsafe extern "C" fn convex_ffi_version(out_ptr: *mut u8, out_len: usize) -> i64 {
    clear_last_error();
    write_out(VERSION_STR.as_bytes(), out_ptr, out_len)
}

/// Copies the thread-local last error string into `out`.
#[no_mangle]
pub unsafe extern "C" fn convex_last_error(out_ptr: *mut u8, out_len: usize) -> i64 {
    LAST_ERROR.with(|cell| {
        let msg = cell.borrow();
        write_out(msg.as_bytes(), out_ptr, out_len)
    })
}

/// Connects a new `ConvexClient` to `deployment_url` (e.g. `https://<slug>.convex.cloud`).
/// Returns a non-zero handle on success, or `0` on error (read via `convex_last_error`).
#[no_mangle]
pub unsafe extern "C" fn convex_client_new(url_ptr: *const u8, url_len: usize) -> u64 {
    clear_last_error();
    let url = match read_str(url_ptr, url_len) {
        Ok(u) => u,
        Err(e) => {
            set_last_error(e);
            return 0;
        }
    };
    let res = runtime().block_on(async move { ConvexClient::new(&url).await });
    match res {
        Ok(client) => {
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
            clients().lock().unwrap().insert(id, client);
            id
        }
        Err(e) => {
            set_last_error(format!("ConvexClient::new failed: {e}"));
            0
        }
    }
}

/// Sets or clears bearer authentication on a connected client.
#[no_mangle]
pub unsafe extern "C" fn convex_client_set_auth(
    client_id: u64,
    tok_ptr: *const u8,
    tok_len: usize,
) -> i32 {
    clear_last_error();
    let token = match read_str(tok_ptr, tok_len) {
        Ok(t) if !t.is_empty() => Some(t),
        Ok(_) => None,
        Err(e) => {
            set_last_error(e);
            return -1;
        }
    };
    let mut client = {
        let map = clients().lock().unwrap();
        match map.get(&client_id) {
            Some(c) => c.clone(),
            None => {
                set_last_error(format!("unknown client handle {client_id}"));
                return -1;
            }
        }
    };
    runtime().block_on(async move {
        client.set_auth(token).await;
    });
    0
}

unsafe fn run_call(
    kind: &str,
    client_id: u64,
    path_ptr: *const u8,
    path_len: usize,
    args_ptr: *const u8,
    args_len: usize,
    out_ptr: *mut u8,
    out_len: usize,
) -> i64 {
    clear_last_error();
    let path = match read_str(path_ptr, path_len) {
        Ok(p) => p,
        Err(e) => {
            set_last_error(e);
            return -1;
        }
    };
    let args_str = match read_str(args_ptr, args_len) {
        Ok(a) => a,
        Err(e) => {
            set_last_error(e);
            return -1;
        }
    };
    let args = match parse_args_json(&args_str) {
        Ok(a) => a,
        Err(e) => {
            set_last_error(e);
            return -1;
        }
    };
    let mut client = {
        let map = clients().lock().unwrap();
        match map.get(&client_id) {
            Some(c) => c.clone(),
            None => {
                set_last_error(format!("unknown client handle {client_id}"));
                return -1;
            }
        }
    };
    let result = runtime().block_on(async move {
        match kind {
            "query" => client.query(&path, args).await,
            "mutation" => client.mutation(&path, args).await,
            "action" => client.action(&path, args).await,
            _ => unreachable!(),
        }
    });
    match result {
        Ok(fn_res) => {
            let json = format_function_result(fn_res);
            write_out(json.as_bytes(), out_ptr, out_len)
        }
        Err(e) => {
            set_last_error(format!("convex {kind} failed: {e}"));
            -1
        }
    }
}

#[no_mangle]
pub unsafe extern "C" fn convex_client_query(
    client_id: u64,
    path_ptr: *const u8,
    path_len: usize,
    args_ptr: *const u8,
    args_len: usize,
    out_ptr: *mut u8,
    out_len: usize,
) -> i64 {
    run_call("query", client_id, path_ptr, path_len, args_ptr, args_len, out_ptr, out_len)
}

#[no_mangle]
pub unsafe extern "C" fn convex_client_mutation(
    client_id: u64,
    path_ptr: *const u8,
    path_len: usize,
    args_ptr: *const u8,
    args_len: usize,
    out_ptr: *mut u8,
    out_len: usize,
) -> i64 {
    run_call("mutation", client_id, path_ptr, path_len, args_ptr, args_len, out_ptr, out_len)
}

#[no_mangle]
pub unsafe extern "C" fn convex_client_action(
    client_id: u64,
    path_ptr: *const u8,
    path_len: usize,
    args_ptr: *const u8,
    args_len: usize,
    out_ptr: *mut u8,
    out_len: usize,
) -> i64 {
    run_call("action", client_id, path_ptr, path_len, args_ptr, args_len, out_ptr, out_len)
}

/// Opens a realtime WebSocket subscription to a Convex query.
/// Returns a non-zero subscription handle on success, or `0` on error.
#[no_mangle]
pub unsafe extern "C" fn convex_client_subscribe(
    client_id: u64,
    path_ptr: *const u8,
    path_len: usize,
    args_ptr: *const u8,
    args_len: usize,
) -> u64 {
    clear_last_error();
    let path = match read_str(path_ptr, path_len) {
        Ok(p) => p,
        Err(e) => {
            set_last_error(e);
            return 0;
        }
    };
    let args_str = match read_str(args_ptr, args_len) {
        Ok(a) => a,
        Err(e) => {
            set_last_error(e);
            return 0;
        }
    };
    let args = match parse_args_json(&args_str) {
        Ok(a) => a,
        Err(e) => {
            set_last_error(e);
            return 0;
        }
    };
    let mut client = {
        let map = clients().lock().unwrap();
        match map.get(&client_id) {
            Some(c) => c.clone(),
            None => {
                set_last_error(format!("unknown client handle {client_id}"));
                return 0;
            }
        }
    };
    let sub_res = runtime().block_on(async move { client.subscribe(&path, args).await });
    match sub_res {
        Ok(sub) => {
            let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
            subs().lock().unwrap().insert(id, sub);
            id
        }
        Err(e) => {
            set_last_error(format!("convex subscribe failed: {e}"));
            0
        }
    }
}

/// Waits up to `timeout_ms` for the next realtime query update on `sub_id`.
/// Returns >0 (JSON bytes written), 0 (timed out with no new update), or <0 (error / closed).
#[no_mangle]
pub unsafe extern "C" fn convex_sub_next(
    sub_id: u64,
    timeout_ms: u64,
    out_ptr: *mut u8,
    out_len: usize,
) -> i64 {
    clear_last_error();
    let mut sub = match subs().lock().unwrap().remove(&sub_id) {
        Some(s) => s,
        None => {
            set_last_error(format!("unknown subscription handle {sub_id}"));
            return -1;
        }
    };
    let next_item = runtime().block_on(async {
        if timeout_ms == 0 {
            Ok(sub.next().await)
        } else {
            tokio::time::timeout(Duration::from_millis(timeout_ms), sub.next()).await
        }
    });
    subs().lock().unwrap().insert(sub_id, sub);
    match next_item {
        Ok(Some(fn_res)) => {
            let json = format_function_result(fn_res);
            write_out(json.as_bytes(), out_ptr, out_len)
        }
        Ok(None) => {
            set_last_error("subscription stream ended");
            -1
        }
        Err(_) => 0, // timeout with no update
    }
}

/// Closes and frees a subscription handle.
#[no_mangle]
pub extern "C" fn convex_sub_free(sub_id: u64) -> i32 {
    if subs().lock().unwrap().remove(&sub_id).is_some() {
        0
    } else {
        -1
    }
}

/// Closes and frees a client handle.
#[no_mangle]
pub extern "C" fn convex_client_free(client_id: u64) -> i32 {
    if clients().lock().unwrap().remove(&client_id).is_some() {
        0
    } else {
        -1
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_and_json_roundtrip() {
        let mut buf = [0u8; 128];
        let n = unsafe { convex_ffi_version(buf.as_mut_ptr(), buf.len()) };
        assert!(n > 0);
        let s = std::str::from_utf8(&buf[..n as usize]).unwrap();
        assert!(s.contains("convex-rs 0.11.1"));
        assert!(s.contains("alpha/unofficial"));

        let args = parse_args_json(r#"{"limit": 10, "text": "hello", "done": false}"#).unwrap();
        assert_eq!(args.len(), 3);
        let back = convex_value_to_json(Value::Object(args));
        assert_eq!(back["text"], "hello");
        assert_eq!(back["done"], false);
    }

    #[test]
    fn invalid_handle_sets_last_error() {
        let mut buf = [0u8; 256];
        let path = b"tasks:list";
        let args = b"{}";
        let rc = unsafe {
            convex_client_query(
                999_999,
                path.as_ptr(),
                path.len(),
                args.as_ptr(),
                args.len(),
                buf.as_mut_ptr(),
                buf.len(),
            )
        };
        assert_eq!(rc, -1);
        let err_len = unsafe { convex_last_error(buf.as_mut_ptr(), buf.len()) };
        assert!(err_len > 0);
        let err = std::str::from_utf8(&buf[..err_len as usize]).unwrap();
        assert!(err.contains("unknown client handle"));
    }
}
