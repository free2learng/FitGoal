export function youtubeEmbedUrl(url: string) {
  if (!url) return "";

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace("www.", "").replace("m.", "");

    if ((host === "youtube.com" || host === "youtube-nocookie.com") && parsed.pathname.startsWith("/embed/")) {
      const id = parsed.pathname.split("/embed/")[1].split("?")[0].split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }

    if (host === "youtube.com" && parsed.pathname === "/watch") {
      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }

    if (host === "youtube.com" && parsed.pathname.startsWith("/shorts/")) {
      const id = parsed.pathname.split("/shorts/")[1]?.split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }

    if (host === "youtu.be") {
      const id = parsed.pathname.replace("/", "").split("?")[0];
      return id ? `https://www.youtube.com/embed/${id}` : "";
    }
  } catch {
    return "";
  }

  return "";
}

export function youtubeExternalUrl(url: string) {
  const embed = youtubeEmbedUrl(url);
  if (!embed) return url;
  const id = embed.split("/embed/")[1];
  return `https://www.youtube.com/watch?v=${id}`;
}

// The feed only plays real, direct video files. Old placeholder links (MDN sample clips and the
// bulk-uploaded demo clips that were assigned to unrelated titles) are treated as "no video yet".
export function isPublishableVideoUrl(url: string | undefined | null) {
  const value = url ?? "";
  if (!/\.(mp4|webm|ogg)(\?.*)?$/i.test(value)) return false;
  if (value.includes("interactive-examples.mdn.mozilla.net")) return false;
  if (value.includes("upload.wikimedia.org") || value.includes("/fitgoal-videos/open-source/")) return false;
  return true;
}

export type VideoFeedStatus = "live" | "hidden" | "needs-direct-link";

// Why a video_library row is, or is not, in the app's feed. Used by the feed and shown to admins.
export function videoFeedStatus(row: { is_published?: boolean | null; video_url?: string | null }): VideoFeedStatus {
  if (row.is_published === false) return "hidden";
  if (!isPublishableVideoUrl(row.video_url)) return "needs-direct-link";
  return "live";
}
