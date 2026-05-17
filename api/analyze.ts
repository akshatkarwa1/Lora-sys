import { GoogleGenAI } from "@google/genai";

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { prompt } = req.body;
    const openRouterKey = process.env.OPENROUTER_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY1;

    const tryGemini = async () => {
      if (!geminiKey) return null;
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey as string });
        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash",
          contents: [{
            parts: [{ text: prompt }]
          }],
          config: {
            systemInstruction: "You are a professional RF and LoRa network intelligence system. Analyze telemetry and provide actionable optimization strategies and root cause analysis.",
          }
        });
        return response.text;
      } catch (err: any) {
        console.error("Gemini attempt failed:", err.message);
        return null;
      }
    };

    const tryOpenRouter = async () => {
      if (!openRouterKey || openRouterKey === "undefined") return null;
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
        return data.choices?.[0]?.message?.content || null;
      } catch (err: any) {
        console.error("OpenRouter attempt failed:", err.message);
        return null;
      }
    };

    // Main logic: Gemini FIRST, then OpenRouter
    const geminiResult = await tryGemini();
    if (geminiResult) {
      return res.status(200).json({ analysis: geminiResult });
    }

    const openRouterResult = await tryOpenRouter();
    if (openRouterResult) {
      return res.status(200).json({ analysis: openRouterResult });
    }

    return res.status(401).json({ 
      error: "AI Error: Both GEMINI_API_KEY and OPENROUTER_API_KEY are missing, invalid, or exhausted." 
    });
  } catch (error: any) {
    console.error("AI Analysis failed:", error);
    return res.status(500).json({ error: `Intelligent decision engine offline. Error: ${error.message}` });
  }
}
