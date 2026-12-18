const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const windowMs = 60_000;
const maxRequests = 12;
const hits = new Map();

app.use("/api", (req, res, next) => {
  const key = req.ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (recent.length >= maxRequests) return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  recent.push(now);
  hits.set(key, recent);
  next();
});

app.get("/health", (_req, res) => res.json({ ok: true, app: "GENESIS Discovery Lab" }));

app.post("/api/explore", async (req, res) => {
  const { question, field = "", language = "English" } = req.body || {};
  if (typeof question !== "string" || question.trim().length < 8) {
    return res.status(400).json({ error: "Please enter a research question with at least 8 characters." });
  }
  if (question.length > 2500 || String(field).length > 120) {
    return res.status(400).json({ error: "Input is too long." });
  }
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!apiKey || !model) {
    return res.status(503).json({ error: "The AI service is not configured yet. A server administrator must set OPENAI_API_KEY and OPENAI_MODEL." });
  }

  const prompt = `You are GENESIS, a cautious research-ideation assistant. Respond in ${language}.
Help explore the question below. Do not claim an idea is novel, proven, or a discovery unless supported by verifiable evidence. Do not invent citations, data, or experiments already performed.
Return clear sections:
1. Research question
2. Plausible hypothesis (label it as unverified)
3. Why it might be worth investigating
4. Assumptions and uncertainties
5. Safe, low-risk first step (no hazardous experiments)
6. What evidence could disprove the hypothesis
7. What sources or expert review would be needed
8. Confidence level and limitations.
If the topic involves medical, legal, financial, dangerous, or high-stakes activity, keep guidance general and recommend qualified adult/professional oversight.
Field: ${String(field).trim() || "Not specified"}
Question: ${question.trim()}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45_000);
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: prompt }),
      signal: controller.signal
    });
    clearTimeout(timer);
    const data = await response.json();
    if (!response.ok) {
      return res.status(502).json({ error: data.error?.message || "The AI provider returned an error." });
    }
    const output = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(part => part.type === "output_text")
      .map(part => part.text)
      .join("\n");
    return res.json({ result: output || "No text response was returned." });
  } catch (err) {
    return res.status(502).json({ error: err.name === "AbortError" ? "The request timed out. Please try again." : "Could not reach the AI service." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`GENESIS is running on port ${port}`));
