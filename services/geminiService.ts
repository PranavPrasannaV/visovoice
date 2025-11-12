
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { AnalysisResult } from '../types';

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}
const ai = new GoogleGenAI({ apiKey: API_KEY });

const fileToGenerativePart = async (file: File) => {
  const base64EncodedDataPromise = new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.readAsDataURL(file);
  });
  return {
    inlineData: { data: await base64EncodedDataPromise, mimeType: file.type },
  };
};

export const analyzeImage = async (imageFile: File): Promise<AnalysisResult> => {
  const imagePart = await fileToGenerativePart(imageFile);

  const prompt = `You are an expert at analyzing diagrams, charts, and flowcharts for visually impaired users. Analyze the provided image and generate a structured description. Your response MUST be a JSON object.

  1.  **summary**: A concise, one-paragraph overview of the diagram's purpose and content.
  2.  **nodes**: An array of objects, where each object represents a distinct element (box, circle, etc.). Each node should have an 'id' (a unique number), a 'label' (the text inside the node), and a 'description' (a brief explanation of the node's role).
  3.  **links**: An array of objects describing the connections (arrows, lines). Each link should specify 'from' and 'to' using the node IDs, and a 'description' of the connection (e.g., "arrow pointing from Start to Process").
  4.  **narrationSteps**: An array of strings, providing a step-by-step audio walkthrough. Start with the summary, then describe each node and its connections in a logical order. Each string in the array will be a separate audio clip.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [{ text: prompt }, imagePart] },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          nodes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                label: { type: Type.STRING },
                description: { type: Type.STRING },
              },
              required: ["id", "label", "description"],
            },
          },
          links: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                from: { type: Type.INTEGER },
                to: { type: Type.INTEGER },
                description: { type: Type.STRING },
              },
              required: ["from", "to", "description"],
            },
          },
          narrationSteps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["summary", "nodes", "links", "narrationSteps"],
      },
    },
  });

  const jsonText = response.text.trim();
  return JSON.parse(jsonText) as AnalysisResult;
};

export const generateAudio = async (text: string): Promise<string> => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say with a clear, calm, and helpful voice: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("Failed to generate audio from TTS API.");
    }
    return base64Audio;
};
