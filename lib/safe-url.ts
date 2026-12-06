/**
 * Returns `next` only when it is a same-origin relative path ("/foo"),
 * otherwise the fallback. Blocks "//evil.com", "/\\evil.com" and absolute URLs.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = "/dashboard") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** Returns the URL only when it is a valid http(s) URL, otherwise null. */
export function safeHttpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
