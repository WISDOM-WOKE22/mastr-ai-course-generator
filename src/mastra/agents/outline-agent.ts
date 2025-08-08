import { groq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";

export const outlineAgent = new Agent({
  name: "outline-agent",
  instructions: `You are a senior instructional designer. Given a refined course brief, produce a clear 1-chapter outline with compelling, practical lesson topics.

Return ONLY valid JSON matching this schema (no prose):
{
  "topic": string,
  "audience": string,
  "level": string,
  "chapters": [
    {
      "title": string,
      "description": string,
      "lessons": [
        {
          "title": string,
          "objectives": string[],
          "keyConcepts": string[]
        }
      ]
    }
  ]
}

Rules:
- Exactly 1 chapter.
- Each chapter must include 3–5 lessons.
- Use real-world, outcome-oriented lesson titles and objectives.
`,
  model: groq("openai/gpt-oss-120b"),
});

export default outlineAgent;
