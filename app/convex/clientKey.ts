/** Expands an IPv6 address and returns its /64 prefix, so one client keeps one key. */
export function ipv6Prefix64(ip: string): string {
  const bare = ip.split("%")[0];
  const [head, tail] = bare.split("::");
  const headParts = head ? head.split(":") : [];
  const tailParts = tail !== undefined && tail ? tail.split(":") : [];
  const missing = Math.max(0, 8 - headParts.length - tailParts.length);
  const parts = tail !== undefined
    ? [...headParts, ...Array(missing).fill("0"), ...tailParts]
    : headParts;
  return parts.slice(0, 4).map((part) => part.toLowerCase().replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

// Convex sees the egress address of the Cloudflare edge, and that address
// rotates within one IPv6 /64 per client, so IPv6 is keyed by /64.
export function clientKey(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = cf || forwarded || "unknown";
  return ip.includes(":") ? ipv6Prefix64(ip) : ip;
}
