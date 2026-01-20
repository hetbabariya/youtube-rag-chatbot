const $ = (id) => document.getElementById(id);

const elVideoId = $("videoId");
const elMessages = $("messages");
const elForm = $("form");
const elQuestion = $("question");
const elSend = $("send");
const elStatus = $("status");
const elClear = $("clear");
const elVideoSelect = $("videoSelect");
const elLangSelect = $("langSelect");

const CHAT_STORE_KEY = "yt_chat_by_video";
const LAST_SELECTED_VIDEO_KEY = "yt_last_selected_video";
const LAST_SELECTED_LANG_KEY = "yt_last_selected_lang";

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderMarkdown(md) {
  if (!md) return "";
  let html = escapeHtml(md);

  // Inline styles: bold, italic, code
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  const lines = html.split(/\r?\n/);
  const out = [];
  let inList = false;

  for (const line of lines) {
    const listMatch = line.match(/^\s*-\s+(.+)/);
    if (listMatch) {
      if (!inList) {
        inList = true;
        out.push("<ul>");
      }
      out.push(`<li>${listMatch[1]}</li>`);
    } else {
      if (inList) {
        out.push("</ul>");
        inList = false;
      }
      if (line.trim()) {
        out.push(`<p>${line}</p>`);
      }
    }
  }
  if (inList) out.push("</ul>");

  return out.join("");
}

function addBubble(text, kind) {
  const div = document.createElement("div");
  div.className = `bubble ${kind}`;
  div.innerHTML = renderMarkdown(text);
  elMessages.appendChild(div);
  elMessages.scrollTop = elMessages.scrollHeight;
}

function setStatus(text) {
  elStatus.textContent = text || "";
}

async function sendMessage(msg) {
  return await chrome.runtime.sendMessage(msg);
}

async function loadChatStore() {
  const data = await chrome.storage.local.get([CHAT_STORE_KEY]);
  return data?.[CHAT_STORE_KEY] && typeof data[CHAT_STORE_KEY] === "object" ? data[CHAT_STORE_KEY] : {};
}

async function saveChatStore(store) {
  await chrome.storage.local.set({ [CHAT_STORE_KEY]: store });
}

async function getLastSelectedVideo() {
  const data = await chrome.storage.local.get([LAST_SELECTED_VIDEO_KEY]);
  return typeof data?.[LAST_SELECTED_VIDEO_KEY] === "string" ? data[LAST_SELECTED_VIDEO_KEY] : "";
}

async function setLastSelectedVideo(videoId) {
  await chrome.storage.local.set({ [LAST_SELECTED_VIDEO_KEY]: videoId });
}

async function getLastSelectedLang() {
  const data = await chrome.storage.local.get([LAST_SELECTED_LANG_KEY]);
  return typeof data?.[LAST_SELECTED_LANG_KEY] === "string" ? data[LAST_SELECTED_LANG_KEY] : "en";
}

async function setLastSelectedLang(lang) {
  await chrome.storage.local.set({ [LAST_SELECTED_LANG_KEY]: lang });
}

async function refreshVideoId() {
  const res = await sendMessage({ type: "GET_ACTIVE_VIDEO_ID" });
  const vid = res?.videoId || "";
  elVideoId.textContent = vid ? `Video: ${vid}` : "Video: — (open a YouTube video)";
  return vid;
}

function renderMessages(items) {
  elMessages.innerHTML = "";
  for (const m of items) {
    addBubble(m.content, m.role === "user" ? "user" : "bot");
  }
}

async function getRecentVideos() {
  const res = await sendMessage({ type: "LIST_RECENT_VIDEOS" });
  return Array.isArray(res?.videos) ? res.videos : [];
}

function setSelectOptions(videoIds, selected) {
  elVideoSelect.innerHTML = "";

  const opt = document.createElement("option");
  opt.value = "";
  opt.textContent = "Current video";
  elVideoSelect.appendChild(opt);

  for (const id of videoIds) {
    const o = document.createElement("option");
    o.value = id;
    o.textContent = id;
    elVideoSelect.appendChild(o);
  }

  elVideoSelect.value = selected || "";
}

async function getSelectedVideoId() {
  const current = await refreshVideoId();
  const selected = String(elVideoSelect.value || "").trim();
  return selected || current;
}

async function loadChatFor(videoId) {
  if (!videoId) {
    elMessages.innerHTML = "";
    return;
  }
  const store = await loadChatStore();
  const items = Array.isArray(store?.[videoId]) ? store[videoId] : [];
  renderMessages(items);
}

async function appendChat(videoId, role, content) {
  if (!videoId) return;
  const store = await loadChatStore();
  const items = Array.isArray(store?.[videoId]) ? store[videoId] : [];
  items.push({ role, content: String(content) });
  store[videoId] = items.slice(-80);
  await saveChatStore(store);
}

async function ask(videoId, question) {
  const store = await loadChatStore();
  const items = Array.isArray(store?.[videoId]) ? store[videoId] : [];
  const last = items.slice(-12).map((m) => ({ role: m.role, content: m.content }));
  const lang = String(elLangSelect.value || "en");
  return await sendMessage({ type: "CHAT_ASK", videoId, question, chatHistory: last, language: lang });
}

function setBusy(busy) {
  elSend.disabled = busy;
  elQuestion.disabled = busy;
}

async function init() {
  const current = await refreshVideoId();
  const recent = await getRecentVideos();
  const lastSelected = await getLastSelectedVideo();
  const selected = lastSelected && recent.includes(lastSelected) ? lastSelected : "";
  const lastLang = await getLastSelectedLang();
  elLangSelect.value = lastLang || "en";
  setSelectOptions(recent, selected);

  const initialVid = selected || current;
  if (selected) elVideoId.textContent = `Video: ${selected} (saved)`;
  await loadChatFor(initialVid);
  setStatus("");

  // Keep video id fresh while the popup is open.
  setInterval(() => {
    refreshVideoId().catch(() => {});
  }, 700);
}

elClear.addEventListener("click", () => {
  (async () => {
    const vid = await getSelectedVideoId();
    const store = await loadChatStore();
    if (vid) delete store[vid];
    await saveChatStore(store);
    elMessages.innerHTML = "";
    setStatus("Conversation cleared.");
    setTimeout(() => setStatus(""), 1000);
  })().catch(() => {});
});

elVideoSelect.addEventListener("change", () => {
  (async () => {
    const current = await refreshVideoId();
    const selected = String(elVideoSelect.value || "").trim();
    if (selected) {
      await setLastSelectedVideo(selected);
      elVideoId.textContent = `Video: ${selected} (saved)`;
      await loadChatFor(selected);
      return;
    }

    // "Current video" selected
    await setLastSelectedVideo("");
    elVideoId.textContent = current ? `Video: ${current}` : "Video: — (open a YouTube video)";
    await loadChatFor(current);
  })().catch(() => {});
});

elLangSelect.addEventListener("change", () => {
  (async () => {
    const lang = String(elLangSelect.value || "en");
    await setLastSelectedLang(lang);
  })().catch(() => {});
});

elForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const question = String(elQuestion.value || "").trim();
  if (!question) return;

  const videoId = await getSelectedVideoId();
  if (!videoId) {
    addBubble("Open a YouTube video tab first.", "error");
    return;
  }

  addBubble(question, "user");
  await appendChat(videoId, "user", question);
  elQuestion.value = "";

  try {
    setBusy(true);
    setStatus("Thinking…");
    const res = await ask(videoId, question);
    if (!res?.ok) {
      addBubble(res?.error || "Request failed.", "error");
    } else {
      const answer = String(res?.answer || "");
      addBubble(answer, "bot");
      await appendChat(videoId, "assistant", answer);
    }
  } catch (err) {
    addBubble(err?.message || String(err), "error");
  } finally {
    setBusy(false);
    setStatus("");
  }
});

init().catch((e) => {
  setStatus(e?.message || String(e));
});
