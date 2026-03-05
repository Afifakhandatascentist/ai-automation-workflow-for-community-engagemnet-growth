import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeVideo(youtubeUrl: string) {
  const model = "gemini-3-flash-preview";
  
  let transcriptText = "";
  try {
    const tRes = await fetch(`/api/transcript?url=${encodeURIComponent(youtubeUrl)}`);
    if (tRes.ok) {
      const tData = await tRes.json();
      transcriptText = tData.transcript;
    }
  } catch (e) {
    console.warn("Could not fetch transcript, falling back to URL context", e);
  }

  const prompt = `Analyze this YouTube video: ${youtubeUrl}. 
  ${transcriptText ? `Here is the full transcription: ${transcriptText}` : "Please use your URL context tool to analyze the video content."}
  
  1. Provide a detailed transcription or a highly detailed summary of the video content.
  2. Extract the key points and main takeaways.
  3. Identify the target audience and what would resonate with them.
  4. Suggest a personalized outreach message for community members.
  
  Format the output as a JSON object with keys: "transcription", "keyPoints", "summary", "audienceInsights", "outreachTemplate". "keyPoints" should be an array of strings.`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        tools: [{ urlContext: {} }]
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    throw error;
  }
}
