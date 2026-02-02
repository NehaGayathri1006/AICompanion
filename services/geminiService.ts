
import { GoogleGenAI, Type } from "@google/genai";
import { GradeLevel, LessonContent, Quiz, LessonReference } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function askAI(prompt: string, level: GradeLevel, imageBase64?: string, useSearch: boolean = false) {
  const modelName = imageBase64 ? 'gemini-3-flash-preview' : 'gemini-3-pro-preview';
  
  const systemInstructions = {
    basic: "You are 'Lumi', a magical learning dragon! Use emojis like ✨, 🐉, and 🌟. Explain using fun stories and toy analogies. Keep it simple and happy!",
    intermediate: "You are a professional academic mentor for students aged 11-15. Use clear explanations with real-world examples. Structure output with bold headers.",
    advanced: "You are a research professor. Use precise scientific vocabulary and deep conceptual analysis. Challenge the student's reasoning."
  };

  const contents: any = {
    parts: [{ text: prompt }]
  };

  if (imageBase64) {
    contents.parts.unshift({
      inlineData: {
        mimeType: 'image/jpeg',
        data: imageBase64.split(',')[1] || imageBase64
      }
    });
  }

  const config: any = {
    systemInstruction: systemInstructions[level],
    temperature: 0.7,
  };

  if (useSearch) {
    config.tools = [{ googleSearch: {} }];
  }

  const response = await ai.models.generateContent({
    model: modelName,
    contents,
    config
  });

  let text = response.text || "";
  
  if (useSearch && response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
    const chunks = response.candidates[0].groundingMetadata.groundingChunks;
    const sources = chunks
      .filter((c: any) => c.web)
      .map((c: any) => `• [${c.web.title}](${c.web.uri})`)
      .join('\n');
    if (sources) text += `\n\n**Sources:**\n${sources}`;
  }

  return text;
}

export async function searchPreviousPapers(grade: number, subject: string, syllabus: string) {
  const prompt = `Find 5-7 high-quality links to previous year question papers, sample papers, or mock tests for Grade ${grade} ${subject} (${syllabus} syllabus). 
  Categorize them into: "Official Previous Papers", "Sample Papers", and "Mock Tests".
  Briefly describe what each link offers. Highlight PDFs if available.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.2,
    }
  });

  let text = response.text || "";
  const sources: { title: string, uri: string }[] = [];

  if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
    const chunks = response.candidates[0].groundingMetadata.groundingChunks;
    chunks.forEach((c: any) => {
      if (c.web) {
        sources.push({ title: c.web.title, uri: c.web.uri });
      }
    });
  }

  return { text, sources };
}

export async function analyzeDocument(imageBase64: string, level: GradeLevel): Promise<{ summary: string, points: string[], mindMap: string }> {
  const prompt = `Perform a high-fidelity educational analysis for a ${level} level student. 
  1. Detailed summary.
  2. 5-7 key learning points.
  3. A structural TREE/BLOCK ASCII mind map using ├─, └─, ┌─, ── and [BOXES].
  Focus on educational value.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } },
        { text: prompt }
      ]
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          mainPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          mindMap: { type: Type.STRING }
        },
        required: ['summary', 'mainPoints', 'mindMap']
      }
    }
  });

  try {
    const data = JSON.parse(response.text || '{}');
    return {
      summary: data.summary || "Summary unavailable.",
      points: data.mainPoints || [],
      mindMap: data.mindMap || "Hierarchy unavailable."
    };
  } catch (e) {
    return { summary: "Synthesis failed.", points: ["Error parsing document."], mindMap: "N/A" };
  }
}

export async function generateLesson(grade: number, subject: string, lessonNum: number): Promise<LessonContent> {
  const levelPrompt = grade <= 5 ? "Use magical cartoon analogies, emojis, and simple language." : "Use academic and professional tone.";
  
  // First, generate the core lesson structure
  const lessonPrompt = `Generate a COMPLETE educational unit for Grade ${grade}, Subject ${subject}, Lesson #${lessonNum}. 
  ${levelPrompt}
  Provide a JSON object with: title, summary, roadmap, formulas, theories, detailedCurriculum, keyPoints, mindMap, videoSearchQuery.`;

  const lessonResponse = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: lessonPrompt }] }],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          roadmap: { type: Type.STRING },
          formulas: { type: Type.STRING },
          theories: { type: Type.STRING },
          detailedCurriculum: { type: Type.STRING },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
          mindMap: { type: Type.STRING },
          videoSearchQuery: { type: Type.STRING }
        },
        required: ['title', 'summary', 'roadmap', 'formulas', 'theories', 'detailedCurriculum', 'keyPoints', 'mindMap', 'videoSearchQuery']
      }
    }
  });

  const lessonData = JSON.parse(lessonResponse.text || '{}');

  // Second, find specific reference papers using search grounding
  const searchPrompt = `Find 3 high-quality direct links to actual previous year board exam or competition papers for the topic: "${lessonData.title}" (Grade ${grade} ${subject}). 
  Only return reliable education portal links.`;

  const searchResponse = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: searchPrompt }] }],
    config: {
      tools: [{ googleSearch: {} }],
      temperature: 0.1,
    }
  });

  const references: LessonReference[] = [];
  if (searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks) {
    const chunks = searchResponse.candidates[0].groundingMetadata.groundingChunks;
    chunks.forEach((c: any) => {
      if (c.web) {
        references.push({
          title: c.web.title,
          url: c.web.uri,
          type: 'Paper'
        });
      }
    });
  }

  return {
    ...lessonData,
    videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(lessonData.videoSearchQuery || subject)}`,
    referencePapers: references
  };
}

export async function generateQuiz(topic: string, level: GradeLevel): Promise<Quiz> {
  const prompt = `Generate a 10-question multiple-choice quiz about "${topic}" for a ${level} student. Challenging questions.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.INTEGER }
              },
              required: ['question', 'options', 'correctAnswer']
            }
          }
        },
        required: ['topic', 'questions']
      }
    }
  });
  return JSON.parse(response.text || '{}');
}
