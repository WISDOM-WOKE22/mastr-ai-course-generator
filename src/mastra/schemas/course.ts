import { z } from "zod";

export const refinedPromptSchema = z.object({
  refinedPrompt: z.string(),
  chapterIndex: z.number().int().min(0).optional(),
});

export const outlineSchema = z.object({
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

export const lessonInputSchema = z.object({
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

export const lessonOutputSchema = z.object({
  chapterTitle: z.string(),
  lessonTitle: z.string(),
  estimatedTimeMins: z.number(),
  sections: z.array(z.object({ heading: z.string(), content: z.string() })),
  examples: z.array(z.string()),
  assessmentQuestions: z.array(z.string()),
  codeExamples: z.array(
    z.object({
      language: z.string(),
      description: z.string(),
      code: z.string(),
    })
  ),
  content: z.string(),
});

export const evaluationSchema = z.object({
  summary: z.string(),
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  actionItems: z.array(z.string()),
  overallScore: z.number(),
});

export type Outline = z.infer<typeof outlineSchema>;
export type LessonOutput = z.infer<typeof lessonOutputSchema>;
export type Evaluation = z.infer<typeof evaluationSchema>;
