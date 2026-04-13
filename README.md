# Spec Writer

**Turn rough notes into a structured engineering spec in minutes.**

Vague requirements cause engineers to build the wrong thing — or burn days in clarification loops. Paste your raw notes (Slack threads, Granola meeting notes, Zoom transcripts, bullet points, whatever) and the AI turns them into a clean spec with: problem statement, proposed solution, acceptance criteria, edge cases, out-of-scope, and open questions.

---

## For everyone — no coding required

### What you need
- A free [Anthropic account](https://console.anthropic.com) to get an API key (takes 2 minutes)
- A computer with a browser

### How to use it

1. **Clone or download this repo**
   Click the green **Code** button above → **Download ZIP** → unzip it

2. **Install Node.js** if you don't have it
   Download from [nodejs.org](https://nodejs.org) — install the "LTS" version

3. **Open a terminal** in the project folder
   - Mac: right-click the folder → "New Terminal at Folder"
   - Windows: open the folder, click the address bar, type `cmd`, press Enter

4. **Run these two commands:**
   ```
   npm install
   npm start
   ```

5. **Open your browser** and go to `http://localhost:3000`

6. **Add your API key** — click "Add API Key" in the top right and paste your key from [console.anthropic.com](https://console.anthropic.com/settings/keys). It's stored in your browser only.

7. **Paste your notes** and click **Generate Spec**

### Tips
- The messier your notes, the more useful the output — don't clean them up first
- Use the context panels (Slack, Granola, Zoom) to paste supporting material
- Copy the output as Markdown or download it as a `.md` file to paste into Notion, Linear, GitHub, etc.
- Your API key is stored locally in your browser and never leaves your machine except to call Anthropic's API directly

---

## Technical setup

### Requirements
- Node.js 18+
- An Anthropic API key

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/spec-writer.git
cd spec-writer
npm install
```

### Configuration

```bash
cp .env.example .env
```

Edit `.env` and add your API key:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Alternatively, users can enter their key directly in the browser UI — it's stored in `localStorage` and sent to the server only to proxy the Anthropic API call.

### Running

```bash
# Production
npm start

# Development (auto-restarts on file changes, Node 18+)
npm run dev
```

The server runs on port `3000` by default. Change it with the `PORT` env var.

### Architecture

```
spec-writer/
├── server.js          # Express server — proxies requests to Anthropic API
├── public/
│   └── index.html     # Single-page UI (vanilla HTML/CSS/JS, no build step)
├── .env.example
└── package.json
```

- **Backend:** Express + `@anthropic-ai/sdk`, streams responses via SSE
- **Model:** `claude-opus-4-6`
- **Frontend:** Vanilla JS, no framework, no build step — edit `public/index.html` directly
- **Auth:** API key from `.env` or browser `localStorage`, never persisted server-side

### Deploying

The app is a standard Node.js server. Deploy to any platform that runs Node:

- **Railway / Render / Fly.io:** connect the repo, set `ANTHROPIC_API_KEY` as an environment variable, done
- **Heroku:** same — `npm start` is the start command
- **Self-hosted:** `npm start`, reverse-proxy with nginx

If you deploy publicly, remove the browser API-key input flow and rely solely on the server-side `ANTHROPIC_API_KEY` env var to avoid exposing keys.
