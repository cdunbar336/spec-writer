require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const PROVIDER = (process.env.API_PROVIDER || "anthropic").toLowerCase();

// ── Client factory ────────────────────────────────────────────────────────────

function createClient(clientApiKey) {
  if (PROVIDER === "bedrock") {
    const { AnthropicBedrock } = require("@anthropic-ai/sdk");
    return new AnthropicBedrock({
      awsRegion: process.env.AWS_REGION || "us-east-1",
      // Credential chain: IAM role > AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY env vars
    });
  }

  if (PROVIDER === "vertex") {
    const AnthropicVertex = require("@anthropic-ai/vertex").default;
    return new AnthropicVertex({
      projectId: process.env.VERTEX_PROJECT_ID,
      region: process.env.VERTEX_REGION || "us-east5",
      // Credential chain: GOOGLE_APPLICATION_CREDENTIALS > workload identity
    });
  }

  // Default: Anthropic direct API
  const Anthropic = require("@anthropic-ai/sdk").default;
  const key = process.env.ANTHROPIC_API_KEY || clientApiKey;
  if (!key) {
    throw new Error(
      "No API key found. Set ANTHROPIC_API_KEY in your environment or enter one in the UI."
    );
  }
  return new Anthropic({ apiKey: key });
}

function getModel() {
  if (process.env.MODEL_ID) return process.env.MODEL_ID;
  if (PROVIDER === "bedrock") return "us.anthropic.claude-opus-4-5-20251101-v1:0";
  if (PROVIDER === "vertex") return "claude-opus-4-5@20251101";
  return "claude-opus-4-6";
}

// ── System prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an expert technical spec writer. Your job is to convert rough notes,
ideas, and context into a clear, structured engineering spec that engineers can immediately act on.

Output the spec as clean Markdown with exactly these sections in this order:

## Problem Statement
What problem are we solving? Why does it matter? Who is affected?

## Proposed Solution
High-level description of the approach. What are we building?

## Acceptance Criteria
A checklist of specific, testable conditions that must be true for this to be "done".
Use GitHub-flavored markdown checkboxes: - [ ] criterion

## Edge Cases
Specific scenarios that require special handling. Be concrete.

## Out of Scope
What this work explicitly does NOT include. Be decisive — this prevents scope creep.

## Open Questions
Things that must be answered before or during implementation. Assign an owner if inferable.

---
Rules:
- Be specific and concrete, not vague
- Write acceptance criteria an engineer can actually test
- If context is thin, note it in Open Questions rather than inventing details
- Use plain language — avoid jargon unless it's already in the notes
- Do not add sections beyond the six listed above`;

// ── Route ─────────────────────────────────────────────────────────────────────

app.post("/api/generate", async (req, res) => {
  const { notes, slack, granola, zoom, apiKey } = req.body;

  if (!notes || notes.trim().length === 0) {
    return res.status(400).json({ error: "Notes are required." });
  }

  let client;
  try {
    // For Bedrock/Vertex, client API key is ignored — auth is handled by IAM/GCP credentials
    client = createClient(PROVIDER === "anthropic" ? apiKey : undefined);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const contextParts = [];
  if (slack?.trim()) contextParts.push(`### Slack Context\n${slack.trim()}`);
  if (granola?.trim()) contextParts.push(`### Granola Notes\n${granola.trim()}`);
  if (zoom?.trim()) contextParts.push(`### Zoom Transcript\n${zoom.trim()}`);

  const contextBlock =
    contextParts.length > 0
      ? `\n\n---\n## Additional Context\n\n${contextParts.join("\n\n")}`
      : "";

  const userMessage = `Please write an engineering spec based on the following notes.\n\n## Raw Notes\n${notes.trim()}${contextBlock}`;

  try {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await client.messages.stream({
      model: getModel(),
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    });

    for await (const chunk of stream) {
      if (
        chunk.type === "content_block_delta" &&
        chunk.delta.type === "text_delta"
      ) {
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    const message =
      err?.status === 401
        ? "Authentication failed. Check your credentials."
        : err?.message || "Something went wrong generating the spec.";

    if (!res.headersSent) {
      res.status(500).json({ error: message });
    } else {
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  }
});

// ── Start ─────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\nSpec Writer running at http://localhost:${PORT}`);
  console.log(`Provider: ${PROVIDER} | Model: ${getModel()}\n`);
});
