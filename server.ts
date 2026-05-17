import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API route for AI Analysis
  app.post("/api/analyze", async (req, res) => {
    try {
      const { prompt } = req.body;
      const openRouterKey = process.env.OPENROUTER_API_KEY;
      const geminiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY1;

      const fallbackToGemini = async () => {
        if (!geminiKey) {
          return res.status(401).json({ error: "AI Error: Both OPENROUTER_API_KEY and GEMINI_API_KEY are missing or invalid." });
        }
        try {
          const ai = new GoogleGenAI({ apiKey: geminiKey as string });
          const geminiResponse = await ai.models.generateContent({
            model: "gemini-2.0-flash",
            contents: [{
              parts: [{ text: prompt }]
            }],
            config: {
              systemInstruction: "You are a professional RF and LoRa network intelligence system. Analyze telemetry and provide actionable optimization strategies and root cause analysis.",
            }
          });
          return res.json({ analysis: geminiResponse.text || 'No Gemini insight available.' });
        } catch (err: any) {
          return res.status(500).json({ error: `Intelligent decision engine offline. Gemini Error: ${err.message}` });
        }
      };

      if (openRouterKey && openRouterKey !== "undefined") {
        try {
          const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${openRouterKey}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              "model": "meta-llama/llama-3.3-70b-instruct",
              "messages": [
                {"role": "system", "content": "You are an elite RF Signal Processing Engineer and LoRaWAN optimization specialist. Analyze telemetry data to identify root causes of signal degradation (Fresnel zone issues, RFI, multi-path) and suggest specific hardware/software tuning (SF, BW, Antenna polarity)."},
                {"role": "user", "content": prompt}
              ]
            })
          });
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;
          
          if (response.ok && content) {
            return res.json({ analysis: content });
          } else {
            console.warn("OpenRouter issue (likely tokens exhausted), falling back to Gemini...");
            return fallbackToGemini();
          }
        } catch (fetchErr) {
          console.warn("OpenRouter fetch failed, falling back to Gemini...");
          return fallbackToGemini();
        }
      } else {
        return fallbackToGemini();
      }
    } catch (error: any) {
      console.error("AI Analysis failed:", error);
      return res.status(500).json({ error: `Intelligent decision engine offline. Error: ${error.message}` });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
