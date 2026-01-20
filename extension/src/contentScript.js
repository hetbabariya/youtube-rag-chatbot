function getVideoIdFromLocation() {
  try {
    const url = new URL(window.location.href);

    // Standard watch URL: https://www.youtube.com/watch?v=VIDEO_ID
    const v = url.searchParams.get("v");
    if (v) return v;

    // Shorts URL: https://www.youtube.com/shorts/VIDEO_ID
    const shortsMatch = url.pathname.match(/^\/shorts\/([^/?#]+)/);
    if (shortsMatch?.[1]) return shortsMatch[1];

    // Embed URL: https://www.youtube.com/embed/VIDEO_ID
    const embedMatch = url.pathname.match(/^\/embed\/([^/?#]+)/);
    if (embedMatch?.[1]) return embedMatch[1];

    return "";
  } catch {
    return "";
  }
}

let lastSent = "";

async function sendIfChanged() {
  const videoId = getVideoIdFromLocation();
  if (!videoId) return; // skip empty IDs (e.g., homepage or navigation glitches)
  if (videoId === lastSent) return;

  try {
    const res = await chrome.runtime.sendMessage({ type: "YT_VIDEO_ID", videoId });
    if (res?.ok) {
      lastSent = videoId;
    } else {
      console.debug("YT_VIDEO_ID send returned not ok", res);
    }
  } catch (err) {
    // Keep lastSent unchanged so we retry on the next tick if this failed.
    console.debug("YT_VIDEO_ID send failed", err?.message || err);
  }
}

// Initial
sendIfChanged();

// YouTube SPA navigation event (best signal when available)
window.addEventListener("yt-navigate-finish", () => {
  sendIfChanged();
});

// Fallback: poll for location changes (robust across YouTube variants)
let lastHref = window.location.href;
setInterval(() => {
  if (window.location.href !== lastHref) {
    lastHref = window.location.href;
    sendIfChanged();
  }
}, 500);
