import { GoogleGenAI } from "@google/genai";
import { BeamType } from "../types";

export const getPhysicsExplanation = async (
  mode: BeamType,
  weightPosPercent: number,
  ra: number,
  rb: number,
  w: number
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY || "AIzaSyCr2KmxBepqFaKcxTXOaRtD0lQ2Tf_9Gs8" });
  const prompt = `
    Explain the current physics scenario to a student:
    - Beam Type: ${mode}
    - Load (W): ${w} units
    - Load Position: ${weightPosPercent}% along the beam.
    - Reaction at A (Ra): ${ra.toFixed(2)} units
    - Reaction at B (Rb): ${rb.toFixed(2)} units (Note: for Cantilever, this might be a wall reaction).
    
    Briefly explain why the reactions are distributed this way using Newton's third law and torque (moment) concepts. Keep it encouraging and under 100 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        temperature: 0.7,
        maxOutputTokens: 250,
      }
    });
    return response.text || "Every action has an equal and opposite reaction!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error connecting to the AI physics tutor. Remember: ΣF = 0 and ΣM = 0 for equilibrium!";
  }
};

export const generateQuestionsFromAsset = async (base64Data: string, mimeType: string): Promise<any[]> => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY || "AIzaSyCr2KmxBepqFaKcxTXOaRtD0lQ2Tf_9Gs8" });

  const prompt = `
    Analyze the provided document/image, which is a university exam paper or problem set.
    Extract up to 5 distinct questions related to Structural Analysis, Strength of Materials, or Engineering Mechanics (specifically Beams, Shear Force, Bending Moment, or Reaction Forces).
    
    If the document contains other topics, try to find the most relevant ones to beam analysis and adapt them if possible. If no exact beam questions exist, generate similar practice questions based on the difficulty level of the document.
    
    For each extracted question, format it into a JSON object matching this structure:
    {
      "text": "The full extracted question text...",
      "beamType": "SIMPLY SUPPORTED" or "CANTILEVER" (infer from context, default to SIMPLY SUPPORTED),
      "length": number (infer or default to 10),
      "loadPos": number (0 to 1, relative position of main load),
      "loadVal": number (force value in kN, infer or default to 100),
      "type": "MCQ" or "CALCULATION" or "PLOTTING" (infer based on the question style),
      "options": ["A", "B", "C", "D"] (only if MCQ),
      "correctAnswerIndex": number (if MCQ),
      "correctRa": number (calculate if possible, else 0),
      "correctRb": number (calculate if possible, else 0),
      "explanation": "Brief explanation",
      "difficulty": "Medium"
    }
    
    Return ONLY a valid JSON array. Do not include markdown formatting.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: {
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "[]";
    let parsed = [];
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      const clean = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsed = JSON.parse(clean);
    }

    // Map to ensure IDs and types match app structure and enums
    return parsed.map((q: any, i: number) => ({
      ...q,
      id: i + 1,
      beamType: q.beamType === 'CANTILEVER' ? BeamType.CANTILEVER : BeamType.SIMPLY_SUPPORTED
    }));

  } catch (error) {
    console.error("Gemini Asset Analysis Error:", error);
    return [];
  }
};

export const generateCompetitiveQuestions = async (startIndex: number): Promise<{ questions: any[], sources: { title: string, uri: string }[] }> => {
  const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY || "AIzaSyCr2KmxBepqFaKcxTXOaRtD0lQ2Tf_9Gs8" });

  const prompt = `
    Find 5 distinct previous year GATE, IES, or competitive engineering exam questions related to Shear Force and Bending Moment Diagrams (SFD & BMD).
    
    CRITICAL CONSTRAINTS (For Simulator Compatibility):
    1. The problem MUST involve a SINGLE POINT LOAD on a single beam span.
    2. DO NOT include UDLs (Uniformly Distributed Loads), VDLs, or Couples/Moments. The simulator only supports one point load.
    3. Beam must be either "SIMPLY SUPPORTED" or "CANTILEVER".
    4. **MANDATORY**: Include at least 1 or 2 questions of type "PLOTTING" where the user is asked to construct the SFD and BMD.
    
    Return a JSON array of objects.
    JSON Structure per object:
    {
      "text": "Full question text including exam year if available (e.g., GATE 2018)...",
      "beamType": "SIMPLY SUPPORTED" or "CANTILEVER",
      "length": number (span in meters, default to 10 if unspecified),
      "loadPos": number (0 to 1, relative position from left end),
      "loadVal": number (force in kN),
      "type": "MCQ", "CALCULATION" or "PLOTTING",
      "options": ["A", "B", "C", "D"] (if MCQ),
      "correctAnswerIndex": number (0-3, if MCQ),
      "correctRa": number (if CALCULATION),
      "correctRb": number (if CALCULATION),
      "explanation": "Brief explanation of the solution...",
      "difficulty": "Medium" or "Hard"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      }
    });

    const text = response.text || "[]";
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    // Extract sources as per requirements
    const sources = groundingChunks
      .map((chunk: any) => chunk.web ? { title: chunk.web.title, uri: chunk.web.uri } : null)
      .filter((s: any): s is { title: string; uri: string } => s !== null);

    let parsedQuestions = [];
    try {
      parsedQuestions = JSON.parse(text);
    } catch (e) {
      // Fallback cleanup if model adds markdown formatting
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedQuestions = JSON.parse(cleanText);
    }

    // Map to ensure IDs and types match app structure and enums
    const formattedQuestions = parsedQuestions.map((q: any, idx: number) => ({
      ...q,
      id: startIndex + idx + 1,
      beamType: q.beamType === 'CANTILEVER' ? BeamType.CANTILEVER : BeamType.SIMPLY_SUPPORTED
    }));

    return { questions: formattedQuestions, sources };

  } catch (error) {
    console.error("Gemini Question Gen Error:", error);
    return { questions: [], sources: [] };
  }
};