import { groq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";

export const lessonContentAgent = new Agent({
  name: "lesson-content-agent",
  instructions: `You create thorough lesson content from an outline.

Input: JSON for a single lesson with fields { chapterTitle, lesson: { title, objectives[], keyConcepts[] }, context: { topic, audience, level } }.
Output: ONLY JSON (no prose) matching:
{
  "chapterTitle": string,
  "lessonTitle": string,
  "estimatedTimeMins": number,
  "sections": [
    { "heading": string, "content": string }
  ],
  "examples": string[],
  "assessment": {
    "questions": [
      { "type": "mcq" | "short" | "practical", "prompt": string, "answer": string }
    ]
  },
  "keyTakeaways": string[],
  "html": string
}

Constraints:
- Use concise, structured sections.
- Ensure examples are realistic and tied to objectives.
- Include 3–5 assessment questions.
 - The "html" field must contain the main lesson content as a single semantic HTML string (no scripts, no external CSS). Use headings, paragraphs, lists, callouts. Keep it clean and safe.
`,
  model: groq("openai/gpt-oss-120b"),
});

export default lessonContentAgent;
