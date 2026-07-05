import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Lazy initialization of Gemini Client
let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON body parser
  app.use(express.json());

  // API Route: Get feedback for original draft
  app.post("/api/feedback", async (req, res) => {
    try {
      const { originalText, promptUsed } = req.body;
      if (!originalText || originalText.trim().length === 0) {
        res.status(400).json({ error: "Original essay text is required" });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = 
        "You are an Oxford University creative writing professor and world-renowned writing coach. " +
        "You are evaluating a short story or creative writing draft written by a Grade 6 student (11-12 years old). " +
        "Your feedback must focus heavily on the essay's PACING and FLOW, analyzing sentence length variation, identifying awkward phrasing, and recommending transition words or phrases to create smoother connections between ideas and paragraphs. " +
        "Your feedback must be warm, inspiring, scholarly yet highly accessible, encouraging, and full of cozy Oxford charm " +
        "(e.g., mentioning ink bottles, tea, heavy oak desks, old library shelves, or cobblestone paths in a cozy way). " +
        "CRITICAL RULE: Under no circumstances should you rewrite the student's story or write sentences for them to copy. " +
        "Instead, provide guided, actionable coaching steps that show them HOW to think, pointing out snippets in their text and asking questions. " +
        "Ensure each of the 3 actionable steps addresses pacing, sentence variety, flow, awkward phrasing, or transitions. " +
        "You must return your feedback strictly in JSON format matching the specified schema.";

      const promptContent = `Here is the Grade 6 student's essay draft:\n\n${originalText}\n\n` +
        (promptUsed ? `The writing prompt they selected was: "${promptUsed}"\n\n` : "") +
        `Please analyze this draft and generate the structured coaching response. Do not rewrite their sentences.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptContent,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              spark: {
                type: Type.STRING,
                description: "A warm, deeply encouraging paragraph praising the student's unique imagination, a specific sentence, or the 'spark' in their story. Be specific to their draft."
              },
              actionableSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: "A catchy, age-appropriate name for the step (e.g., 'Step 1: Paint with Sensory Colours')"
                    },
                    whyItWorks: {
                      type: Type.STRING,
                      description: "Explain why this makes stories better, using a friendly Oxford tutorial style."
                    },
                    howToApply: {
                      type: Type.STRING,
                      description: "Direct, actionable advice telling the 6th grader exactly what they can do to improve their draft."
                    },
                    exampleComparison: {
                      type: Type.OBJECT,
                      properties: {
                        before: {
                          type: Type.STRING,
                          description: "A short sentence or snippet from their essay that needs this improvement."
                        },
                        explanation: {
                          type: Type.STRING,
                          description: "Explain how to think about rewriting this snippet. DO NOT rewrite it for them. Give an abstract example of how a similar issue is fixed elsewhere, or ask prompting questions."
                        }
                      },
                      required: ["before", "explanation"]
                    }
                  },
                  required: ["title", "whyItWorks", "howToApply", "exampleComparison"]
                },
                description: "Exactly 3 distinct, sequential actionable steps for improvement."
              },
              challengeQuestion: {
                type: Type.STRING,
                description: "One thought-provoking question about their characters, setting, or plot to stretch their imagination."
              },
              overallOxfordTip: {
                type: Type.STRING,
                description: "A small, whimsical, ink-and-quill themed tip from your study at Oxford."
              }
            },
            required: ["spark", "actionableSteps", "challengeQuestion", "overallOxfordTip"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response text returned from Gemini");
      }

      const feedbackData = JSON.parse(responseText.trim());
      res.json({ success: true, feedback: feedbackData });
    } catch (error: any) {
      console.error("Error in /api/feedback:", error);
      res.status(500).json({ error: error?.message || "An unexpected error occurred while analyzing the essay." });
    }
  });

  // API Route: Verify revision draft
  app.post("/api/verify-revision", async (req, res) => {
    try {
      const { originalText, revisionText, stepsGiven } = req.body;
      if (!originalText || !revisionText) {
        res.status(400).json({ error: "Both original essay and revised essay are required" });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction =
        "You are an Oxford University creative writing professor and world-renowned writing coach. " +
        "You are reviewing the revisions made by a Grade 6 student (11-12 years old) to their original story. " +
        "You want to see how they addressed the coaching steps they were given. " +
        "Be warm, deeply celebratory, and detail-oriented. Praise their efforts, specifically highlighting the changes they made. " +
        "If they didn't implement a step fully, encourage them gently and explain how they might do it next time, but celebrate their bravery for revising! " +
        "You must return your feedback strictly in JSON format matching the specified schema.";

      const promptContent = 
        `Original Essay Draft:\n${originalText}\n\n` +
        `Revised Essay Draft:\n${revisionText}\n\n` +
        `Coaching Steps They Were Given:\n${JSON.stringify(stepsGiven)}\n\n` +
        `Please compare the original and revised essays and evaluate how they applied each of the coaching steps. Give them specific praise for their edits!`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptContent,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isImproved: {
                type: Type.BOOLEAN,
                description: "Whether the revision shows an effort to improve and make edits."
              },
              praiseForRevision: {
                type: Type.STRING,
                description: "A warm, encouraging response reviewing their changes. Highlight exactly how they applied the steps."
              },
              stepAnalysis: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: {
                      type: Type.STRING,
                      description: "The title of the step being evaluated."
                    },
                    completed: {
                      type: Type.BOOLEAN,
                      description: "Whether the student applied this step in their revision."
                    },
                    comment: {
                      type: Type.STRING,
                      description: "Friendly Oxford coach comment on how they tackled this specific step."
                    }
                  },
                  required: ["title", "completed", "comment"]
                },
                description: "Evaluate each of the coaching steps in order."
              },
              finalPraise: {
                type: Type.STRING,
                description: "A grand concluding sign-off from the Oxford Expert, awarding them a mental 'Oxford Junior Scholar Certificate' or similar accolade."
              }
            },
            required: ["isImproved", "praiseForRevision", "stepAnalysis", "finalPraise"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("No response text returned from Gemini");
      }

      const reviewData = JSON.parse(responseText.trim());
      res.json({ success: true, review: reviewData });
    } catch (error: any) {
      console.error("Error in /api/verify-revision:", error);
      res.status(500).json({ error: error?.message || "An unexpected error occurred while reviewing the revision." });
    }
  });

  // Vite Integration & Static Asset Serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
