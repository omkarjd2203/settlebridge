import { modelName } from "./ai";

export function liveConfigured() {
  return process.env.AI_LIVE_ENABLED === "true" &&
    !!process.env.GROQ_API_KEY &&
    process.env.NODE_ENV !== "production" &&
    !process.env.VERCEL &&
    modelName.safeParse(process.env.GROQ_MODEL || "openai/gpt-oss-120b").success;
}
