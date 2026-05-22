import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json({ limit: "20mb" }));

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
const API_KEY = process.env.GEMINI_API_KEY;

if (API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini API client:", err);
  }
} else {
  console.warn("⚠️ Warning: GEMINI_API_KEY is not defined in environment variables. Falling back to educational-simulate mode.");
}

// -------------------------------------------------------------
// API Endpoints (Must be registered FIRST)
// -------------------------------------------------------------

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    hasApiKey: !!API_KEY,
    timestamp: new Date().toISOString()
  });
});

// 1. Personalized Tutoring Chat Route
app.post("/api/ai/tutoring", async (req, res) => {
  const { messages, major, language, courseName } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "messages array is required" });
  }

  const selectedMajor = major || "General Studies";
  const selectedLanguage = language || "English";
  const selectedCourseName = courseName || "General Academic Topic";

  // System instructions for the tutor personality
  const systemInstruction = `You are a world-class supportive academic tutor at a premium university.
Your goal is to help students study smarter, master difficult concepts, and excel in their studies.
The student is majoring in ${selectedMajor} and this lesson is regarding the course: "${selectedCourseName}".
You MUST explain concepts clearly, provide illustrative analogies, break down complex topics step-by-step, and offer practical application examples.
You MUST respond entirely in ${selectedLanguage} language.
Use highly encouraging, clear academic tone, with proper Markdown formatting (bullet points, bold highlights, math equations, code blocks if applicable).
Be direct and helpful. Always offer to quiz them or break things down further if requested.`;

  if (!ai) {
    // Elegant simulation if API Key is missing
    const lastMsgContent = messages[messages.length - 1]?.content || "";
    return res.json({
      role: "model",
      content: `[Simulation Mode (API Key not configured)]
Hi there! I am your University Learning Assistant. It looks like the Gemini API Key is not set up in the Settings. Here is a helpful response regarding: "${lastMsgContent}" for your major ${selectedMajor}. To unlock full, real-time advanced reasoning tutor chats, please save a valid GEMINI_API_KEY in the Secrets panel!`,
      timestamp: new Date().toISOString()
    });
  }

  try {
    // Limit history length to protect tokens
    const trimmedHistory = messages.slice(-10);
    // Format messages for @google/genai SDK format
    // Contents array should be formatted properly
    const contents = trimmedHistory.map(msg => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents as any,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    const replyText = response.text || "I was unable to formulate an explanation. Could you please rephrase your request?";
    res.json({
      role: "model",
      content: replyText,
      timestamp: new Date().toISOString()
    });
  } catch (error: any) {
    console.error("Tutoring API Error:", error);
    res.status(500).json({ error: error?.message || "Internal AI generation failure" });
  }
});

// 2. Lecture Note Summarizer with Web Grounding Option
app.post("/api/ai/summarize", async (req, res) => {
  const { originalText, major, courseName, language, searchWeb } = req.body;

  if (!originalText || typeof originalText !== "string") {
    return res.status(400).json({ error: "originalText is required" });
  }

  const selectedMajor = major || "General Studies";
  const selectedCourseName = courseName || "General Lecture Note";
  const selectedLanguage = language || "English";

  const prompt = `Please summarize the following university course lecture notes or topic text. 
Context:
- Major: ${selectedMajor}
- Course / Topic: ${selectedCourseName}
- Output Language: ${selectedLanguage}

Requirements:
1. Provide a concise, high-yield overview summarizing key concepts, definitions, and formulas or methodologies mentioned.
2. Structure the summary elements into clean sections:
   - "📌 Key Insights & High-Yield Summary" (Bullet points summarizing core details)
   - "💡 Core Concepts & Definitions Explained"
   - "⚡ Step-by-Step Practical Applications or Examples"
   - "📝 Actionable Study Tips & High-Probability Exam Focus Areas"
3. Render everything in beautiful, clear, educational Markdown in ${selectedLanguage}.

Lecture Notes / Material input to summarize:
"""
${originalText}
"""`;

  if (!ai) {
    return res.json({
      summaryText: `### 📌 Summary for: ${selectedCourseName} (Simulated)
- **Topic Context**: University Level Study Partner in major *${selectedMajor}*.
- **Language**: ${selectedLanguage}

*Note: The Gemini API Key is missing. Connect your API key in the secrets drawer to get real live summarization with citation grounding!*

Here is a quick simulated summary overview:
1. **Core Concept**: Efficiently structuring knowledge into bitesized, retainable blocks helps memory retention by up to 150%.
2. **Key Focus**: Be sure to practice retrieval testing rather than passive highlight reading.
3. **Application**: Use structured outlines, flashcards, active synthesis logs, and peer explanation.`,
      webReferences: [
        { title: "Retrieval Practice (Harvard Learning research)", uri: "https://www.retrievalpractice.org/" },
        { title: "How to Study Smarter Not Harder", uri: "https://news.uchicago.edu/story/how-study-smarter-not-harder" }
      ]
    });
  }

  try {
    const runTools = searchWeb ? [{ googleSearch: {} }] : [];

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: `You are an elite academic compiler who condenses university lecture drafts into high-impact, easy-to-read, and structured review outlines. You translate insights elegantly into ${selectedLanguage}.`,
        tools: runTools as any,
        temperature: 0.3
      }
    });

    const summaryText = response.text || "No summary text could be synthesized.";

    // Match grounding chunks if present from Google Search grounding
    const references: Array<{ title: string; uri: string }> = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks && Array.isArray(chunks)) {
      chunks.forEach((chunk: any) => {
        if (chunk.web && chunk.web.uri) {
          references.push({
            title: chunk.web.title || "Academic Resource Links",
            uri: chunk.web.uri
          });
        }
      });
    }

    res.json({
      summaryText,
      webReferences: references
    });
  } catch (error: any) {
    console.error("Summarizer API Error:", error);
    res.status(500).json({ error: error?.message || "Internal summarization generation failure." });
  }
});

// 3. Smart Self-Assessment Quiz Generator
app.post("/api/ai/generate-quiz", async (req, res) => {
  const { summaryText, courseName, language } = req.body;

  if (!summaryText) {
    return res.status(400).json({ error: "summaryText is required to build a quiz" });
  }

  const selectedCourse = courseName || "the lesson material";
  const selectedLanguage = language || "English";

  const prompt = `Based on the following lecture summary regarding "${selectedCourse}", generate a 4-question self-assessment study quiz to verify the student's learning and memory retention.
You MUST formulate exact multiple choice questions matching the material.

The generated response MUST be structured as a JSON array of objects, conforming strictly to the following schema:
Each object in the array represents a single quiz question and must have:
- "question": string, the multiple-choice question text formulated in ${selectedLanguage}
- "options": string array, exactly 4 distinct options formulated in ${selectedLanguage}
- "correctAnswer": string, must EXACTLY match one of the items in the options array
- "explanation": string, a brief supportive explanation in ${selectedLanguage} breaking down why the option is correct.

Do not wrap the JSON output in markdown backticks or any wrapper text, return raw JSON string.

Material:
"""
${summaryText}
"""`;

  if (!ai) {
    // Return sample mock quiz if API Key is not set up
    return res.json([
      {
        question: "Which of the following describes 'Active Recall' study techniques?",
        options: [
          "Rereading the chapter multiple times",
          "Highlighting keys in a textbook",
          "Testing yourself by recalling information from memory",
          "Listening to lecturing audios on repeat"
        ],
        correctAnswer: "Testing yourself by recalling information from memory",
        explanation: "Active Recall stimulates the synapses and forces your neural pathways to retrieve information, embedding it into long-term memory."
      },
      {
        question: "What is the primary psychological benefit of the Spaced Repetition technique?",
        options: [
          "It minimizes physical hand fatigue",
          "It flattens the forgetting curve to retain info longer",
          "It forces the brain to read twice as fast",
          "It eliminates the need for any standard exams"
        ],
        correctAnswer: "It flattens the forgetting curve to retain info longer",
        explanation: "Spaced Repetition schedules review sessions exactly when your brain is about to forget, thereby solidifying memory retention."
      }
    ]);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["question", "options", "correctAnswer", "explanation"]
          }
        },
        temperature: 0.5
      }
    });

    const parsedJson = JSON.parse(response.text?.trim() || "[]");
    res.json(parsedJson);
  } catch (error: any) {
    console.error("Quiz Generator API Error:", error);
    res.status(500).json({ error: error?.message || "Internal quiz generation failure." });
  }
});


// -------------------------------------------------------------
// Vite or Production Handling
// -------------------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
    console.log("Vite middleware mounted in development mode.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static files mounted.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Academic AI Studio Companion Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
