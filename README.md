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

---

## Technical setup

### Requirements
- Node.js 20+
- An Anthropic API key (or AWS Bedrock / GCP Vertex credentials — see below)

### Installation

```bash
git clone https://github.com/cdunbar336/spec-writer.git
cd spec-writer
npm install
```

### Configuration

```bash
cp .env.example .env
```

Edit `.env`. The minimum for direct Anthropic access:

```
ANTHROPIC_API_KEY=sk-ant-...
```

See `.env.example` for all options including Bedrock and Vertex.

### Running

```bash
# Production
npm start

# Development (auto-restarts on file changes)
npm run dev
```

Runs on port `3000` by default. Override with `PORT` env var.

---

## Company / Enterprise deployment

Companies run their own infrastructure and can't use third-party platforms where security
teams don't control the environment. This app ships as a Docker container and supports
AWS Bedrock and GCP Vertex so all traffic stays inside your cloud perimeter.

### Docker

```bash
docker build -t spec-writer .
docker run -p 3000:3000 --env-file .env spec-writer
```

Or with individual env vars:

```bash
docker run -p 3000:3000 \
  -e API_PROVIDER=bedrock \
  -e AWS_REGION=us-east-1 \
  spec-writer
```

### AWS Bedrock

Keeps all API calls inside your AWS account. Uses standard AWS credential chain —
attach an IAM role to your ECS task or EC2 instance. No API keys to manage.

**Required IAM permissions:**
```json
{
  "Effect": "Allow",
  "Action": ["bedrock:InvokeModelWithResponseStream"],
  "Resource": "arn:aws:bedrock:*::foundation-model/anthropic.claude-*"
}
```

**`.env` configuration:**
```
API_PROVIDER=bedrock
AWS_REGION=us-east-1
MODEL_ID=us.anthropic.claude-opus-4-5-20251101-v1:0
```

**Common Bedrock model IDs:**
| Model | ID |
|---|---|
| Claude Opus 4.5 | `us.anthropic.claude-opus-4-5-20251101-v1:0` |
| Claude Sonnet 3.7 | `us.anthropic.claude-3-7-sonnet-20250219-v1:0` |
| Claude Haiku 3.5 | `us.anthropic.claude-haiku-3-5-20241022-v1:0` |

### GCP Vertex AI

Keeps all API calls inside your GCP project. Uses workload identity — attach a service
account to your Cloud Run service or GKE workload. No API keys to manage.

**Required IAM role:** `roles/aiplatform.user` on the project

**`.env` configuration:**
```
API_PROVIDER=vertex
VERTEX_PROJECT_ID=my-gcp-project
VERTEX_REGION=us-east5
MODEL_ID=claude-opus-4-5@20251101
```

**Common Vertex model IDs:**
| Model | ID |
|---|---|
| Claude Opus 4.5 | `claude-opus-4-5@20251101` |
| Claude Sonnet 3.7 | `claude-3-7-sonnet@20250219` |
| Claude Haiku 3.5 | `claude-haiku-3-5@20241022` |

### Auth in front of the app

When deployed internally, sit the app behind your existing SSO proxy. The app itself has
no built-in auth — it relies on your infrastructure layer (Okta, Google IAP, Cloudflare
Access, nginx + your IdP, etc.). This is the standard pattern for internal tooling.

### Architecture

```
spec-writer/
├── server.js          # Express server — provider switching, SSE streaming
├── public/
│   └── index.html     # Single-page UI (vanilla HTML/CSS/JS, no build step)
├── Dockerfile
├── .env.example
└── package.json
```

- **Backend:** Express + `@anthropic-ai/sdk`, streams via SSE
- **Providers:** Anthropic direct, AWS Bedrock, GCP Vertex AI
- **Frontend:** Vanilla JS, no framework, no build step
- **Auth:** Handled at infrastructure layer — the app trusts its network environment
