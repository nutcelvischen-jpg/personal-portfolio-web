/**
 * Personal Portfolio + AI Customer Service Frontend
 *
 * Deployment step:
 * Replace APPS_SCRIPT_URL below with your deployed Google Apps Script Web App URL
 * (ending in /exec), then commit and push to GitHub Pages.
 */
const CONFIG = {
  APPS_SCRIPT_URL: "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL",
  STORAGE_KEY_URL: "alex_portfolio_gas_url",
  STORAGE_KEY_THEME: "alex_portfolio_theme",
  WELCOME_MESSAGE:
    "Hi! I'm Alex's AI concierge (powered by Claude Haiku 5.5). Ask me anything about Alex's background, skills, featured projects, experience, or how to get in touch!"
};

// Multi-turn conversation state sent to Google Apps Script.
// Assistant entries preserve `reasoning_details` unmodified when returned by OpenRouter.
let conversationHistory = [];
let isSending = false;

const els = {
  themeToggle: document.getElementById("themeToggle"),
  yearSpan: document.getElementById("yearSpan"),
  chatLauncher: document.getElementById("chatLauncher"),
  chatPanel: document.getElementById("chatPanel"),
  chatCloseBtn: document.getElementById("chatCloseBtn"),
  chatResetBtn: document.getElementById("chatResetBtn"),
  chatConfigBtn: document.getElementById("chatConfigBtn"),
  chatSettingsDrawer: document.getElementById("chatSettingsDrawer"),
  gasUrlInput: document.getElementById("gasUrlInput"),
  saveGasUrlBtn: document.getElementById("saveGasUrlBtn"),
  chatMessages: document.getElementById("chatMessages"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  chatSendBtn: document.getElementById("chatSendBtn"),
  navAskAiBtn: document.getElementById("navAskAiBtn"),
  heroChatBtn: document.getElementById("heroChatBtn"),
  contactChatBtn: document.getElementById("contactChatBtn")
};

function getEndpointUrl() {
  const saved = (localStorage.getItem(CONFIG.STORAGE_KEY_URL) || "").trim();
  if (saved) return saved;
  if (
    CONFIG.APPS_SCRIPT_URL &&
    CONFIG.APPS_SCRIPT_URL !== "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL"
  ) {
    return CONFIG.APPS_SCRIPT_URL.trim();
  }
  return "";
}

function initTheme() {
  const savedTheme = localStorage.getItem(CONFIG.STORAGE_KEY_THEME);
  if (savedTheme === "light" || savedTheme === "dark") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
  els.themeToggle?.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(CONFIG.STORAGE_KEY_THEME, next);
  });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSimpleMarkdown(text) {
  const escaped = escapeHtml(text);
  const lines = escaped.split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(`<ul>${listItems.join("")}</ul>`);
      listItems = [];
    }
  };

  const applyInline = (line) =>
    line
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^[-*]\s+/.test(line)) {
      listItems.push(`<li>${applyInline(line.replace(/^[-*]\s+/, ""))}</li>`);
    } else if (line === "") {
      flushList();
    } else {
      flushList();
      blocks.push(`<p>${applyInline(line)}</p>`);
    }
  }
  flushList();

  return blocks.join("") || `<p>${escaped}</p>`;
}

function appendMessage(role, content, isError = false) {
  const bubble = document.createElement("div");
  bubble.className = `msg ${
    isError ? "msg-error" : role === "user" ? "msg-user" : "msg-assistant"
  }`;

  if (role === "user") {
    bubble.textContent = content;
  } else {
    bubble.innerHTML = formatSimpleMarkdown(content);
  }

  els.chatMessages.appendChild(bubble);
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  return bubble;
}

function appendTypingIndicator() {
  const bubble = document.createElement("div");
  bubble.className = "msg msg-assistant";
  bubble.innerHTML =
    '<div class="typing-dots" aria-label="Assistant is thinking"><span></span><span></span><span></span></div>';
  els.chatMessages.appendChild(bubble);
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  return bubble;
}

function openChat(prefillPrompt) {
  els.chatPanel.hidden = false;
  els.chatLauncher.hidden = true;
  els.chatLauncher.setAttribute("aria-expanded", "true");
  els.chatInput.focus();

  if (prefillPrompt) {
    sendUserMessage(prefillPrompt);
  }
}

function closeChat() {
  els.chatPanel.hidden = true;
  els.chatLauncher.hidden = false;
  els.chatLauncher.setAttribute("aria-expanded", "false");
}

function resetConversation() {
  conversationHistory = [];
  els.chatMessages.innerHTML = "";
  appendMessage("assistant", CONFIG.WELCOME_MESSAGE);
}

function buildDemoFallbackReply(userText) {
  const q = userText.toLowerCase();
  if (q.includes("project") || q.includes("built") || q.includes("work")) {
    return (
      "**[Demo Mode — Backend URL not configured yet]**\n\n" +
      "Alex has shipped projects including:\n" +
      "- **Zero-Server Personal AI Portfolio** (GitHub Pages + Google Apps Script + Claude Haiku 5.5)\n" +
      "- **PulseOps Workflow Tracker** (React, TypeScript, FastAPI)\n" +
      "- **SnapNotes Markdown Studio** (Vanilla JS & IndexedDB)\n\n" +
      "To connect your live Claude Haiku 5.5 backend, click the gear icon above and paste your deployed Google Apps Script Web App URL."
    );
  }
  if (q.includes("skill") || q.includes("stack") || q.includes("tech")) {
    return (
      "**[Demo Mode — Backend URL not configured yet]**\n\n" +
      "Alex specializes in **TypeScript, React / Next.js, Node.js, Python (FastAPI), Google Apps Script**, and **LLM integrations** via OpenRouter.\n\n" +
      "Click the gear icon at the top of this chat to connect your Google Apps Script `/exec` URL!"
    );
  }
  if (q.includes("available") || q.includes("hire") || q.includes("contact")) {
    return (
      "**[Demo Mode — Backend URL not configured yet]**\n\n" +
      "Alex is based in Taipei and open to interesting collaborations and full-stack / AI engineering opportunities. You can reach out at `alex.chen.demo@example.com`.\n\n" +
      "Connect your Google Apps Script URL in the gear settings (or `app.js`) to enable live Claude Haiku responses."
    );
  }
  return (
    "**[Demo Mode — Backend URL not configured yet]**\n\n" +
    "Alex Chen is a Senior Full-Stack Engineer in Taipei with 5+ years of experience building web apps, automation pipelines, and AI assistants.\n\n" +
    "To activate live answers from **Claude Haiku 5.5**, paste your deployed Google Apps Script Web App URL in `app.js` (or via the gear icon in this chat header)."
  );
}

async function sendUserMessage(rawText) {
  const text = rawText.trim();
  if (!text || isSending) return;

  isSending = true;
  els.chatSendBtn.disabled = true;
  els.chatInput.value = "";
  autoResizeTextarea();

  appendMessage("user", text);
  conversationHistory.push({ role: "user", content: text });

  const endpoint = getEndpointUrl();
  const typingEl = appendTypingIndicator();

  try {
    if (!endpoint) {
      await new Promise((resolve) => setTimeout(resolve, 450));
      typingEl.remove();
      const fallback = buildDemoFallbackReply(text);
      appendMessage("assistant", fallback);
      conversationHistory.push({ role: "assistant", content: fallback });
      return;
    }

    // Use text/plain so the browser treats this as a CORS simple request
    // and avoids an OPTIONS preflight that Google Apps Script does not handle.
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8"
      },
      body: JSON.stringify({
        messages: conversationHistory
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    typingEl.remove();

    if (data.error) {
      throw new Error(data.error);
    }

    const assistantContent =
      data.assistantMessage?.content || data.reply || "I didn't receive a response.";
    appendMessage("assistant", assistantContent);

    // Preserve reasoning_details unmodified for multi-turn continuity
    const assistantEntry = {
      role: "assistant",
      content: assistantContent
    };
    if (
      data.assistantMessage &&
      data.assistantMessage.reasoning_details !== undefined &&
      data.assistantMessage.reasoning_details !== null
    ) {
      assistantEntry.reasoning_details = data.assistantMessage.reasoning_details;
    }
    conversationHistory.push(assistantEntry);
  } catch (err) {
    typingEl.remove();
    // Roll back the failed user turn so the user can retry cleanly
    conversationHistory.pop();
    appendMessage(
      "assistant",
      `Sorry, I couldn't reach the AI backend (${err.message}). Please check your Google Apps Script deployment URL and permissions ("Who has access: Anyone").`,
      true
    );
  } finally {
    isSending = false;
    els.chatSendBtn.disabled = false;
    els.chatInput.focus();
  }
}

function autoResizeTextarea() {
  els.chatInput.style.height = "auto";
  els.chatInput.style.height = `${Math.min(els.chatInput.scrollHeight, 110)}px`;
}

function initChat() {
  resetConversation();

  els.gasUrlInput.value = getEndpointUrl();

  els.chatLauncher.addEventListener("click", () => openChat());
  els.chatCloseBtn.addEventListener("click", closeChat);
  els.chatResetBtn.addEventListener("click", resetConversation);

  els.navAskAiBtn?.addEventListener("click", () => openChat());
  els.heroChatBtn?.addEventListener("click", () => openChat());
  els.contactChatBtn?.addEventListener("click", () => openChat());

  els.chatConfigBtn.addEventListener("click", () => {
    els.chatSettingsDrawer.hidden = !els.chatSettingsDrawer.hidden;
    if (!els.chatSettingsDrawer.hidden) {
      els.gasUrlInput.value = getEndpointUrl();
      els.gasUrlInput.focus();
    }
  });

  els.saveGasUrlBtn.addEventListener("click", () => {
    const val = els.gasUrlInput.value.trim();
    if (val) {
      localStorage.setItem(CONFIG.STORAGE_KEY_URL, val);
    } else {
      localStorage.removeItem(CONFIG.STORAGE_KEY_URL);
    }
    els.chatSettingsDrawer.hidden = true;
    appendMessage(
      "assistant",
      val
        ? "Saved your Google Apps Script endpoint URL in this browser! Ask a question to test the live connection."
        : "Cleared the custom endpoint URL. Using default configuration."
    );
  });

  els.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendUserMessage(els.chatInput.value);
  });

  els.chatInput.addEventListener("input", autoResizeTextarea);
  els.chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendUserMessage(els.chatInput.value);
    }
  });

  document.querySelectorAll("[data-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prompt = btn.getAttribute("data-prompt");
      if (prompt) openChat(prompt);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  if (els.yearSpan) {
    els.yearSpan.textContent = String(new Date().getFullYear());
  }
  initTheme();
  initChat();
});
