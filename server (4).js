const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "Genray AI backend is running ✅" });
});

app.post("/generate", async (req, res) => {
  const { topic, style, lighting, camera } = req.body;

  if (!topic) {
    return res.status(400).json({ error: "Topic is required" });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "API key not configured" });
  }

  const userMsg =
    "Topic: " + topic +
    "\nStyle: " + (style || "Cinematic") +
    "\nLighting: " + (lighting || "Golden hour") +
    "\nCamera: " + (camera || "Wide angle") +
    '\n\nReturn ONLY a raw JSON object, no markdown, no backticks:\n{"imagePrompt":"detailed 80-120 word image prompt for Midjourney/DALLE including subject, setting, style, lighting, camera, mood, quality keywords","imageTags":["tag1","tag2","tag3","tag4"],"videoPrompt":"detailed 80-120 word video prompt for Sora/Runway including camera motion, pacing, atmosphere, mood","videoTags":["tag1","tag2","tag3","tag4"]}';

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        max_tokens: 1000,
        messages: [
          {
            role: "system",
            content: "You are an expert AI prompt engineer. Always return only raw valid JSON, no markdown, no explanation."
          },
          {
            role: "user",
            content: userMsg
          }
        ],
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error ? errData.error.message : "HTTP " + response.status;
      return res.status(response.status).json({ error: errMsg });
    }

    const data = await response.json();
    const raw = data.choices[0].message.content.trim();
    const clean = raw.replace(/^```json\s*/, "").replace(/^```\s*/, "").replace(/\s*```$/, "").trim();
    const parsed = JSON.parse(clean);

    res.json(parsed);
  } catch (err) {
    console.error("Error:", err.message);
    res.status(500).json({ error: err.message || "Something went wrong" });
  }
});

app.listen(PORT, () => {
  console.log("Genray AI backend running on port " + PORT);
});
