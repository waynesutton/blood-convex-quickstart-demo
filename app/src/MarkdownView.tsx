import { useEffect, useMemo, useRef } from "react";
import { marked } from "marked";

interface MarkdownViewProps {
  markdown: string;
}

const COPY_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>';

const CHECK_SVG =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';

export function MarkdownView({ markdown }: MarkdownViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const html = useMemo(() => {
    return marked.parse(markdown, { async: false, gfm: true }) as string;
  }, [markdown]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const pres = Array.from(root.querySelectorAll("pre"));
    for (const pre of pres) {
      if (pre.parentElement?.classList.contains("code-block-wrap")) continue;
      const wrap = document.createElement("div");
      wrap.className = "code-block-wrap";
      pre.parentNode?.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
      btn.addEventListener("click", async () => {
        const text = pre.textContent ?? "";
        try {
          await navigator.clipboard.writeText(text);
          btn.innerHTML = `${CHECK_SVG}<span>Copied</span>`;
          setTimeout(() => {
            btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
          }, 1500);
        } catch {
          btn.innerHTML = `${COPY_SVG}<span>Copy</span>`;
        }
      });
      wrap.appendChild(btn);
    }

    const links = Array.from(root.querySelectorAll("a"));
    for (const a of links) {
      const href = a.getAttribute("href") ?? "";
      if (href.startsWith("http://") || href.startsWith("https://")) {
        a.setAttribute("target", "_blank");
        a.setAttribute("rel", "noopener noreferrer");
      }
    }
  }, [html]);

  return (
    <article
      ref={containerRef}
      className="doc-body"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
