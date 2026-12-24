import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import {
  CATEGORY_DEPARTMENTS,
  type AIClassificationResult,
  type AIVerificationResult,
  type ComplaintCategory,
} from "./types.js";

export const VISION_MODEL = "gemini-helium";

const classificationSchema = z.object({
  category: z
    .enum(["Kachra", "Paani / Gutter", "Street Light", "Road Tooti Hai"])
    .describe("Best matching Karachi municipal complaint category."),
  description: z
    .string()
    .min(8)
    .max(280)
    .describe(
      "Short, clear 1-2 sentence description in simple Roman Urdu mixed with plain English so every citizen can understand.",
    ),
  suggestedPriority: z
    .enum(["High", "Medium", "Low"])
    .describe(
      "Estimated urgency: High for safety hazards, overflowing sewage, major road holes, or huge garbage heaps; Medium for moderate issues; Low for minor issues.",
    ),
  confidence: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe("Confidence score from 0 to 100."),
  department: z
    .string()
    .min(2)
    .describe("Relevant Karachi municipal department (e.g. SSWMB, KWSC, KMC)."),
  aiNote: z
    .string()
    .max(180)
    .describe(
      "Brief note in simple Roman Urdu reminding the user they can edit details if needed.",
    ),
});

const verificationSchema = z.object({
  resolved: z
    .boolean()
    .describe("True if the after photo clearly shows the reported problem was fixed."),
  resolutionScore: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe("Estimated completion score from 0 (not fixed) to 100 (fully fixed)."),
  recommendation: z
    .enum(["Looks Resolved", "Partial Work", "Needs Re-check"])
    .describe("Short verdict for officer and citizen review."),
  summary: z
    .string()
    .min(8)
    .max(320)
    .describe(
      "Simple Roman Urdu + English comparison explaining what changed between Before and After photos. Mention that final confirmation belongs to the citizen.",
    ),
  visibleChanges: z
    .array(z.string())
    .min(1)
    .max(4)
    .describe("1 to 4 concise bullet points describing visible differences."),
});

export function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim() ?? "";
  if (!key || key === "your_gemini_api_key_here") {
    return null;
  }
  return key;
}

export function isApiKeyConfigured(): boolean {
  return getApiKey() !== null;
}

function createClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY configured nahi hai. .env.example ko .env mein copy karke apni key daalein aur server restart karein.",
    );
  }
  return new GoogleGenAI({ apiKey });
}

function formatError(err: unknown, context: string): Error {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("401")) {
    return new Error(
      "GEMINI_API_KEY invalid hai. Google AI Studio se valid key .env mein add karein.",
    );
  }
  return new Error(`${context} failed: ${raw}`);
}

export async function classifyComplaintPhoto(params: {
  buffer: Buffer;
  mimeType: string;
}): Promise<AIClassificationResult> {
  const client = createClient();

  try {
    const interaction = await client.interactions.create({
      model: VISION_MODEL,
      system_instruction:
        "You are the AI civic complaint assistant for SARKAR SUNO AI (Karachi, Pakistan). Analyze the uploaded street/city problem photo carefully. Respond strictly in JSON matching the requested schema. Keep text super simple, polite, and easy to understand for everyone in Karachi (simple Roman Urdu + basic English).",
      input: [
        {
          type: "image",
          mime_type: params.mimeType,
          data: params.buffer.toString("base64"),
        },
        {
          type: "text",
          text: "Identify the civic issue in this photo. Choose exactly one category from: 'Kachra', 'Paani / Gutter', 'Street Light', 'Road Tooti Hai'. Suggest urgency, confidence (0-100), department, and a clear 1-2 sentence description.",
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: z.toJSONSchema(classificationSchema),
      },
    });

    if (!interaction.output_text) {
      throw new Error("Gemini API returned an empty classification response.");
    }

    const parsed = classificationSchema.parse(JSON.parse(interaction.output_text));
    return {
      ...parsed,
      department:
        parsed.department || CATEGORY_DEPARTMENTS[parsed.category],
    };
  } catch (err) {
    throw formatError(err, "Gemini AI photo classification");
  }
}

export async function compareBeforeAfterPhotos(params: {
  category: ComplaintCategory;
  description: string;
  beforeBuffer: Buffer;
  beforeMimeType: string;
  afterBuffer: Buffer;
  afterMimeType: string;
}): Promise<AIVerificationResult> {
  const client = createClient();

  try {
    const interaction = await client.interactions.create({
      model: VISION_MODEL,
      system_instruction:
        "You are the AI resolution verification assistant for SARKAR SUNO AI. Compare the BEFORE complaint photo and AFTER officer-uploaded evidence photo honestly. Never claim certainty if the images show different angles or look unclear — remind the user that final confirmation belongs to the citizen. Respond strictly in JSON matching the requested schema using simple Roman Urdu + basic English.",
      input: [
        {
          type: "text",
          text: `Complaint category: ${params.category}\nReported issue: ${params.description}\n\nImage 1 is BEFORE the work. Image 2 is AFTER the work. Compare them carefully.`,
        },
        {
          type: "image",
          mime_type: params.beforeMimeType,
          data: params.beforeBuffer.toString("base64"),
        },
        {
          type: "image",
          mime_type: params.afterMimeType,
          data: params.afterBuffer.toString("base64"),
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: z.toJSONSchema(verificationSchema),
      },
    });

    if (!interaction.output_text) {
      throw new Error("Gemini API returned an empty verification response.");
    }

    const parsed = verificationSchema.parse(JSON.parse(interaction.output_text));
    return {
      ...parsed,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    throw formatError(err, "Gemini AI before/after comparison");
  }
}
