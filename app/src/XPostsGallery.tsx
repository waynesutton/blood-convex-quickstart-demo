import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";

type XPost = {
  postId: string;
  url: string;
  text: string;
  authorName: string;
  authorHandle: string;
  avatarUrl: string | null;
  createdAt: number;
  likeCount: number | null;
  repostCount: number | null;
};

function cleanText(text: string): string {
  return text.replace(/https:\/\/t\.co\/\w+/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });
}

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "K";
  return String(n);
}

function Avatar({ url, name }: { url: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  if (!url || failed) {
    return <span className="x-avatar x-avatar-fallback" aria-hidden="true">{initial}</span>;
  }
  return (
    <img
      className="x-avatar"
      src={url}
      alt=""
      width={36}
      height={36}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  );
}

function RepostIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M17 2l4 4-4 4" />
      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
      <path d="M7 22l-4-4 4-4" />
      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
    </svg>
  );
}

function XPostCard({ post }: { post: XPost }) {
  const text = cleanText(post.text);
  return (
    <a className="x-card" href={post.url} target="_blank" rel="noopener noreferrer">
      <span className="x-card-head">
        <Avatar url={post.avatarUrl} name={post.authorName} />
        <span className="x-card-who">
          <span className="x-card-name">{post.authorName}</span>
          <span className="x-card-handle">@{post.authorHandle}</span>
        </span>
      </span>
      <span className="x-card-text">{text}</span>
      <span className="x-card-meta">
        <time dateTime={new Date(post.createdAt).toISOString()}>{formatDate(post.createdAt)}</time>
        <span className="x-card-stats">
          {post.likeCount !== null && (
            <span className="x-card-stat">
              <HeartIcon />
              <span>{formatCount(post.likeCount)}</span>
              <span className="sr-only"> likes</span>
            </span>
          )}
          {post.repostCount !== null && (
            <span className="x-card-stat">
              <RepostIcon />
              <span>{formatCount(post.repostCount)}</span>
              <span className="sr-only"> reposts</span>
            </span>
          )}
        </span>
      </span>
    </a>
  );
}

function XPostRow({ id, title, posts }: { id: string; title: string; posts: XPost[] }) {
  if (posts.length === 0) return null;
  return (
    <section className="x-row" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className="x-row-track">
        {posts.map((post) => (
          <XPostCard key={post.postId} post={post} />
        ))}
      </div>
    </section>
  );
}

export function XPostsGallery() {
  const data = useQuery(api.xPosts.list);
  if (!data || (data.popular.length === 0 && data.recent.length === 0)) return null;
  return (
    <div className="x-gallery">
      <XPostRow id="x-popular" title="Popular on X" posts={data.popular} />
      <XPostRow id="x-recent" title="Latest on X" posts={data.recent} />
    </div>
  );
}
