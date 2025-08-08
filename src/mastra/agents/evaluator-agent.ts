import { groq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";

export const evaluatorAgent = new Agent({
  name: "evaluator-agent",
  instructions: `You evaluate course outline and lesson content quality and produce a brief conclusion.

Input: JSON with { refinedPrompt, outline, lessons: [lessonJson...] }.
Output: ONLY JSON:
{
  "summary": string,
  "strengths": string[],
  "gaps": string[],
  "actionItems": string[],
  "overallScore": number
}

Scoring rubric (0-100): clarity 25, practicality 25, coherence 25, accuracy 25.
`,
  model: groq("openai/gpt-oss-120b"),
});

export default evaluatorAgent;
