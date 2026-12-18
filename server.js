
const express = require("express");
const path = require("path");

const app = express();

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Rate limit
const windowMs = 60_000;
const maxRequests = 12;
const hits = new Map();

app.use("/api", (req, res, next) => {
  const key = req.ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(
    (t) => now - t < windowMs
  );

  if (recent.length >= maxRequests) {
    return res.status(429).json({
      error: "Too many requests. Try again in a minute."
    });
  }

  recent.push(now);
  hits.set(key, recent);
  next();
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true, app: "GENESIS Discovery Lab" });
});

// Research exploration
app.post("/api/explore", async (req, res) => {
  const {
    question,
    field = "",
    language = "English"
  } = req.body || {};

  if (
    typeof question !== "string" ||
    question.trim().length < 8
  ) {
    return res.status(400).json({
      error: "Please enter a research question with at least 8 characters."
    });
  }

  if (
    question.length > 2500 ||
    String(field).length > 120
  ) {
    return res.status(400).json({
      error: "Input is too long."
    });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "OPENROUTER_API_KEY is not configured on the server."
    });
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

If the topic involves medical, legal, financial, dangerous, or high-stakes activity, keep guidance general and recommend qualified professional oversight.

Field: ${String(field).trim() || "Not specified"}
Question: ${question.trim()}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://genesis-discovery-lab.vercel.app",
          "X-OpenRouter-Title": "GENESIS Discovery Lab"
        },
        body: JSON.stringify({
          model: "openrouter/free",
          messages: [
            {
              role: "user",
              content: prompt
            }
          ]
        }),
        signal: controller.signal
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenRouter error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "OpenRouter request failed."
      });
    }

    const answer = data.choices?.[0]?.message?.content;

    if (!answer) {
      return res.status(502).json({
        error: "No answer was returned by the AI provider."
      });
    }

    return res.json({ answer });
  } catch (error) {
    console.error("GENESIS error:", error);

    return res.status(500).json({
      error: error.name === "AbortError"
        ? "The AI request timed out. Please try again."
        : "Unable to connect to the AI provider."
    });
  } finally {
    clearTimeout(timeout);
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`GENESIS Discovery Lab running on port ${PORT}`);
});
