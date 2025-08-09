import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import { lintJson } from "../tools/json-lint-tool";

function extractJson(text: string): string {
  if (!text) return "{}";
  const trimmed = String(text).trim();
  // Remove code fences if present
  const fenceMatch = trimmed.match(/```[a-zA-Z]*\n([\s\S]*?)```/);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  // Try to slice from first { to last }
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return trimmed.slice(first, last + 1);
  }
  return trimmed;
}

const refinedPromptSchema = z.object({
  refinedPrompt: z.string(),
  chapterIndex: z.number().int().min(0).optional(),
});

const outlineSchema = z.object({
  topic: z.string(),
  audience: z.string(),
  level: z.string(),
  chapters: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        lessons: z.array(
          z.object({
            title: z.string(),
            objectives: z.array(z.string()),
            keyConcepts: z.array(z.string()),
          })
        ),
      })
    )
    .min(1)
    .max(1),
});

const lessonInputSchema = z.object({
  chapterTitle: z.string(),
  lesson: z.object({
    title: z.string(),
    objectives: z.array(z.string()),
    keyConcepts: z.array(z.string()),
  }),
  context: z.object({
    topic: z.string(),
    audience: z.string(),
    level: z.string(),
  }),
});

const lessonOutputSchema = z.object({
  chapterTitle: z.string(),
  lessonTitle: z.string(),
  estimatedTimeMins: z.number(),
  sections: z.array(z.object({ heading: z.string(), content: z.string() })),
  examples: z.array(z.string()),
  assessment: z.object({
    questions: z.array(
      z.object({
        type: z.enum(["mcq", "short", "practical"]),
        prompt: z.string(),
        answer: z.string(),
      })
    ),
  }),
  keyTakeaways: z.array(z.string()),
  content: z.string(),
});

const evaluationSchema = z.object({
  summary: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  actionItems: z.array(z.string()),
  overallScore: z.number(),
});

const refinePrompt = createStep({
  id: "refine-prompt",
  description: "Refine the user's initial request into a detailed course brief",
  inputSchema: z.object({ userInput: z.string(), chapterIndex: z.number().int().min(0).optional() }),
  outputSchema: refinedPromptSchema,
  execute: async ({ inputData, mastra }) => {
    if (!inputData) throw new Error("Input required");
    const agent = mastra?.getAgent("promptRefinerAgent");
    if (!agent) throw new Error("promptRefinerAgent not found");
    const res = await agent.generate([
      {
        role: "user",
        content:
          `Refine this user request into a detailed course generation instruction and return only the refined text, no extra text.\n{user_input: ${inputData.userInput}}`,
      },
    ]);
    const refinedPrompt = res.text?.trim?.() ?? String(res.text ?? "");
    return { refinedPrompt, chapterIndex: inputData.chapterIndex };
  },
});

const generateOutline = createStep({
  id: "generate-outline",
  description: "Generate 3-chapter outline from refined prompt",
  inputSchema: refinedPromptSchema,
  outputSchema: z.object({ refinedPrompt: z.string(), chapterIndex: z.number().int().min(0).optional(), outline: outlineSchema }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) throw new Error("Refined prompt required");
    const agent = mastra?.getAgent("outlineAgent");
    if (!agent) throw new Error("outlineAgent not found");
    const res = await agent.generate([
      { role: "system", content: "Return only valid JSON." },
      { role: "user", content: inputData.refinedPrompt },
    ]);
    const jsonText = extractJson(String(res.text ?? ""));
    const lint = lintJson("outline", jsonText);
    if (!lint.ok) throw new Error(`Outline JSON invalid: ${lint.errors?.join("; ")}`);
    const outline = lint.data as z.infer<typeof outlineSchema>;
    return { refinedPrompt: inputData.refinedPrompt, chapterIndex: inputData.chapterIndex, outline };
  },
});

const selectChapter = createStep({
  id: "select-chapter",
  description: "Select a single chapter from the outline to generate content for",
  inputSchema: z.object({ refinedPrompt: z.string(), chapterIndex: z.number().int().min(0).optional(), outline: outlineSchema }),
  outputSchema: z.object({ refinedPrompt: z.string(), chapterIndex: z.number().int().min(0), outline: outlineSchema }),
  execute: async ({ inputData }) => {
    if (!inputData) throw new Error("Input required");
    const requested = inputData.chapterIndex ?? 0;
    const maxIndex = Math.max(0, inputData.outline.chapters.length - 1);
    const chapterIndex = Math.min(Math.max(0, requested), maxIndex);
    return { refinedPrompt: inputData.refinedPrompt, chapterIndex, outline: inputData.outline };
  },
});

const generateLessons = createStep({
  id: "generate-lessons",
  description: "Generate detailed lesson content for the selected chapter only",
  inputSchema: z.object({ refinedPrompt: z.string(), chapterIndex: z.number().int().min(0), outline: outlineSchema }),
  outputSchema: z.object({
    refinedPrompt: z.string(),
    outline: outlineSchema,
    lessons: z.array(lessonOutputSchema),
  }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) throw new Error("Outline required");
    const agent = mastra?.getAgent("lessonContentAgent");
    if (!agent) throw new Error("lessonContentAgent not found");

    const results: z.infer<typeof lessonOutputSchema>[] = [];
    const safeIndex = Math.min(Math.max(0, inputData.chapterIndex), inputData.outline.chapters.length - 1);
    const chapter = inputData.outline.chapters[safeIndex];
    for (const lesson of chapter.lessons) {
      const payload = {
        title: chapter.title,
        lesson: {
          title: lesson.title,
          objectives: lesson.objectives,
        },
        context: {
          topic: inputData.outline.topic,
          audience: inputData.outline.audience,
          level: inputData.outline.level,
        },
      };
      const res = await agent.generate([
        { role: "system", content: "Return only valid JSON." },
        { role: "user", content: JSON.stringify(payload) },
      ]);
      const jsonText = extractJson(String(res.text ?? ""));
      const lint = lintJson("lesson", jsonText);
      if (!lint.ok) throw new Error(`Lesson JSON invalid: ${lint.errors?.join("; ")}`);
      const lessonJson = lint.data as z.infer<typeof lessonOutputSchema>;
      results.push(lessonJson);
    }
    return { refinedPrompt: inputData.refinedPrompt, outline: inputData.outline, lessons: results };
  },
});

const evaluateCourse = createStep({
  id: "evaluate-course",
  description: "Evaluate outline and lesson content and produce conclusion",
  inputSchema: z.object({
    refinedPrompt: z.string(),
    outline: outlineSchema,
    lessons: z.array(lessonOutputSchema),
  }),
  outputSchema: z.object({
    refinedPrompt: z.string(),
    outline: outlineSchema,
    lessons: z.array(lessonOutputSchema),
    evaluation: evaluationSchema,
  }),
  execute: async ({ inputData, mastra }) => {
    if (!inputData) throw new Error("Evaluation input required");
    const agent = mastra?.getAgent("evaluatorAgent");
    if (!agent) throw new Error("evaluatorAgent not found");
    const res = await agent.generate([
      { role: "system", content: "Return only valid JSON." },
      { role: "user", content: JSON.stringify(inputData) },
    ]);
    const jsonText = String(res.text ?? "").trim();
    const evaluation = JSON.parse(jsonText);
    return { ...inputData, evaluation };
  },
});

export const courseWorkflow = createWorkflow({
  id: "course-workflow",
  inputSchema: z.object({ userInput: z.string(), chapterIndex: z.number().int().min(0).optional() }),
  outputSchema: z.object({
    refinedPrompt: z.string(),
    outline: outlineSchema,
    lessons: z.array(lessonOutputSchema),
    evaluation: evaluationSchema,
  }),
})
  .then(refinePrompt)
  .then(generateOutline)
  .then(selectChapter)
  .then(generateLessons)
  // .then(evaluateCourse);

courseWorkflow.commit();

export default courseWorkflow;
