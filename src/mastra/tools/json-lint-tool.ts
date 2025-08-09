import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import {
  refinedPromptSchema,
  outlineSchema,
  lessonOutputSchema,
  evaluationSchema,
} from "../schemas/course";

function extractJson(text: string): string {
  if (!text) return "{}";
  const trimmed = String(text).trim();
  const fenceMatch = trimmed.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return trimmed;
}

export const jsonLintTool = createTool({
  id: "json-lint-validate",
  description: "Validate and coerce AI JSON outputs to expected schemas for the course pipeline.",
  inputSchema: z.object({
    kind: z.enum(["refinedPrompt", "outline", "lesson", "evaluation"]).describe("Which schema to validate against"),
    payload: z.string().describe("Raw string (possibly with code fences) that should contain JSON"),
  }),
  outputSchema: z.object({
    ok: z.boolean(),
    errors: z.array(z.string()).optional(),
    data: z.any().optional(),
  }),
  execute: async ({ context }) => {
    const { kind, payload } = context;
    try {
      const jsonText = extractJson(payload);
      const data = JSON.parse(jsonText);
      let parsed: unknown;

      switch (kind) {
        case "refinedPrompt":
          parsed = refinedPromptSchema.pick({ refinedPrompt: true }).parse(data);
          break;
        case "outline":
          parsed = outlineSchema.parse(data);
          break;
        case "lesson":
          parsed = lessonOutputSchema.parse(data);
          break;
        case "evaluation":
          parsed = evaluationSchema.parse(data);
          break;
        default:
          throw new Error(`Unsupported kind: ${kind}`);
      }

      return { ok: true, data: parsed };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return { ok: false, errors: [message] };
    }
  },
});

export default jsonLintTool;

export type JsonKind = "refinedPrompt" | "outline" | "lesson" | "evaluation";

export function lintJson(kind: JsonKind, payload: string): { ok: boolean; data?: unknown; errors?: string[] } {
  try {
    const jsonText = extractJson(payload);
    const data = JSON.parse(jsonText);
    let parsed: unknown;

    switch (kind) {
      case "refinedPrompt":
        parsed = refinedPromptSchema.pick({ refinedPrompt: true }).parse(data);
        break;
      case "outline":
        parsed = outlineSchema.parse(data);
        break;
      case "lesson":
        parsed = lessonOutputSchema.parse(data);
        break;
      case "evaluation":
        parsed = evaluationSchema.parse(data);
        break;
      default:
        throw new Error(`Unsupported kind: ${kind}`);
    }

    return { ok: true, data: parsed };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, errors: [message] };
  }
}
