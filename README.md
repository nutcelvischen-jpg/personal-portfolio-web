# Personal Portfolio Website + AI Customer Service

A static personal introduction website ready for **GitHub Pages**, paired with a **Google Apps Script** backend that connects to **OpenRouter** (`anthropic/claude-haiku-5.5` with `reasoning: { enabled: true }` and multi-turn `reasoning_details` preservation).

## Files

- `index.html` — Portfolio layout (Hero, About, Skills, Projects, Experience, Contact) and floating AI chat widget
- `styles.css` — Responsive dark/light UI styling
- `app.js` — Theme toggle, chat widget logic, and Google Apps Script API client
- `gas/Code.gs` — Google Apps Script backend to paste into your Apps Script project

---

## Step 1: Set Up the Google Apps Script Backend

1. Open your Google Apps Script project (`Code.gs`) and replace its contents with `gas/Code.gs`.
2. In Apps Script **Project Settings** (the gear icon on the left sidebar) → **Script Properties** → **Add script property**:
   - **Property:** `OPENROUTER_API_KEY`
   - **Value:** your OpenRouter API key (`sk-or-v1-...`)
3. Click **Deploy** → **New deployment** → select **Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Authorize the script when prompted and copy the **Web app URL** (ends with `/exec`).

> Note: Every time you edit `Code.gs` later, deploy a **new version** under **Deploy → Manage deployments → Edit → Version: New version** so changes go live.

---

## Step 2: Connect the Frontend & Deploy to GitHub Pages

1. Open `app.js` and replace `"YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL"` in `CONFIG.APPS_SCRIPT_URL` with your deployed `/exec` URL.
2. Customize the simulated personal info in `index.html` and the matching `SYSTEM_PROMPT` inside `gas/Code.gs` with your own bio, projects, and contact links.
3. Push `index.html`, `styles.css`, and `app.js` to your GitHub repository.
4. In your GitHub repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch** (`main` / `/ (root)`).

> Tip: You can also test your Apps Script URL right away in the browser by clicking the gear icon inside the chat widget header (`Configure Apps Script Endpoint`) before editing `app.js`.
