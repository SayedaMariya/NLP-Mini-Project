import { GoogleGenAI, Type } from "@google/genai";
import { Triple } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function extractTriples(text: string): Promise<Triple[]> {
  const prompt = `
    Extract knowledge graph triples from the following text. 
    A triple consists of (Subject, Relation, Object).
    Also identify the type for both Subject and Object.
    
    Text: "${text}"

    Return the data as a JSON array of objects with the following keys:
    subject, relation, object, subjectType, objectType

    Focus on meaningful entities and their relationships. 
    Ensure the output is valid JSON and only contains the array of triples.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              relation: { type: Type.STRING },
              object: { type: Type.STRING },
              subjectType: { type: Type.STRING },
              objectType: { type: Type.STRING }
            }
          }
        }
      }
    });

    const jsonString = response.text || "[]";
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Error extracting triples:", error);
    return [];
  }
}

