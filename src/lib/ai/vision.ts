// Server-only. Sameiginlegt kall á Claude vision fyrir matardagbókina og
// Ferðaæfingu. Tekur eina eða fleiri myndir (t.d. 1–3 myndir eða 6–8 ramma úr
// myndbandi) og skilar texta svarsins. ANTHROPIC_API_KEY má aldrei fara í vafrann.

import Anthropic from "@anthropic-ai/sdk";

type MediaType = "image/jpeg" | "image/png" | "image/webp" | "image/gif";
const ALLOWED: MediaType[] = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export type VisionImage = { base64: string; mediaType: string };

export async function askVision(
  images: VisionImage[],
  system: string,
  userText: string,
  maxTokens = 700,
): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured.");
  }
  if (images.length === 0) throw new Error("No images.");

  const client = new Anthropic();
  const msg = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: maxTokens,
    output_config: { effort: "low" },
    system,
    messages: [
      {
        role: "user",
        content: [
          ...images.map((img) => ({
            type: "image" as const,
            source: {
              type: "base64" as const,
              media_type: ALLOWED.includes(img.mediaType as MediaType)
                ? (img.mediaType as MediaType)
                : ("image/jpeg" as const),
              data: img.base64,
            },
          })),
          { type: "text" as const, text: userText },
        ],
      },
    ],
  });
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}
