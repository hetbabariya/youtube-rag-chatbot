const DEFAULT_BACKEND_BASE_URL = "http://localhost:8000";
const RECENT_VIDEOS_KEY = "yt_recent_videos";

/** @type {Map<number, string>} */
const tabIdToVideoId = new Map();

/** @type {Set<string>} */
const ingestedVideoIds = new Set(); // key: `${videoId}:${language}`

async function loadRecentVideos() {
  const data = await chrome.storage.local.get([RECENT_VIDEOS_KEY]);
  const list = Array.isArray(data?.[RECENT_VIDEOS_KEY]) ? data[RECENT_VIDEOS_KEY] : [];
  return list.filter((x) => typeof x === "string" && x.trim());
}

async function saveRecentVideos(list) {
  await chrome.storage.local.set({ [RECENT_VIDEOS_KEY]: list });
}

async function rememberVideoId(videoId) {
  if (!videoId) return;
  const list = await loadRecentVideos();
  const next = [videoId, ...list.filter((v) => v !== videoId)].slice(0, 20);
  await saveRecentVideos(next);
}

function getVideoIdFromUrl(url) {
  try {
    const u = new URL(url);

    const v = u.searchParams.get("v");
    if (v) return v;

    const shortsMatch = u.pathname.match(/^\/shorts\/([^/?#]+)/);
    if (shortsMatch?.[1]) return shortsMatch[1];

    const embedMatch = u.pathname.match(/^\/embed\/([^/?#]+)/);
    if (embedMatch?.[1]) return embedMatch[1];

    return "";
  } catch {
    return "";
  }
}

async function getBackendBaseUrl() {
  // Backend URL is fixed; adjust here if your server address changes.
  return DEFAULT_BACKEND_BASE_URL;
}

async function ingestIfNeeded(videoId, language = "en") {
  if (!videoId) return;
  const key = `${videoId}:${language || "en"}`;
  if (ingestedVideoIds.has(key)) return;

  const baseUrl = await getBackendBaseUrl();
  const res = await fetch(`${baseUrl}/ingest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_id: videoId, language: language || "en" }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Ingest failed (${res.status}): ${text || res.statusText}`);
  }

  ingestedVideoIds.add(key);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type === "YT_VIDEO_ID" && sender?.tab?.id != null) {
      const tabId = sender.tab.id;
      const videoId = msg.videoId || "";
      tabIdToVideoId.set(tabId, videoId);
      await rememberVideoId(videoId);
      sendResponse({ ok: true });
      return;
    }

    if (msg?.type === "GET_ACTIVE_VIDEO_ID") {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const tabId = tab?.id;

      let videoId = tabId != null ? tabIdToVideoId.get(tabId) || "" : "";

      // If the stored mapping is stale, prefer parsing from the current tab URL.
      if (tab?.url && tab.url.includes("youtube.com")) {
        const fromUrl = getVideoIdFromUrl(tab.url);
        if (fromUrl && fromUrl !== videoId) {
          videoId = fromUrl;
          if (tabId != null) tabIdToVideoId.set(tabId, fromUrl);
          await rememberVideoId(fromUrl);
        }
      }

      // Fallback: derive from URL if content script hasn't sent it yet.
      if (!videoId && tab?.url && tab.url.includes("youtube.com")) {
        videoId = getVideoIdFromUrl(tab.url);
        if (tabId != null && videoId) {
          tabIdToVideoId.set(tabId, videoId);
        }
        await rememberVideoId(videoId);
      }

      sendResponse({ ok: true, videoId });
      return;
    }

    if (msg?.type === "LIST_RECENT_VIDEOS") {
      const list = await loadRecentVideos();
      sendResponse({ ok: true, videos: list });
      return;
    }

    if (msg?.type === "CHAT_ASK") {
      const { videoId, question, chatHistory, language } = msg;
      if (!question || !String(question).trim()) {
        sendResponse({ ok: false, error: "Question is empty." });
        return;
      }

      const baseUrl = await getBackendBaseUrl();
      const vid = String(videoId || "").trim();
      const lang = String(language || "en");
      if (!vid) {
        sendResponse({ ok: false, error: "No YouTube video detected on this tab." });
        return;
      }

      await ingestIfNeeded(vid, lang);

      const res = await fetch(`${baseUrl}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          video_id: vid,
          question: String(question),
          chat_history: Array.isArray(chatHistory) ? chatHistory : [],
          language: lang,
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        sendResponse({ ok: false, error: `Ask failed (${res.status}): ${text || res.statusText}` });
        return;
      }

      const data = await res.json();
      sendResponse({ ok: true, answer: data?.response ?? "" });
      return;
    }

    sendResponse({ ok: false, error: "Unknown message." });
  })().catch((err) => {
    sendResponse({ ok: false, error: err?.message || String(err) });
  });

  // Keep the message channel open for async responses.
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabIdToVideoId.delete(tabId);
});
