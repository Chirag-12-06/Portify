import { z } from "zod";

const ragQuestionCategorySchema = z.enum([
  "PROJECT",
  "EXPERIENCE",
  "CERTIFICATE",
  "EDUCATION",
  "PROFILE",
  "GITHUB",
  "LEETCODE",
]);

const ragQuestionIntentSchema = z.enum([
  "CATEGORY_SPECIFIC",
  "CROSS_CATEGORY",
  "BROAD",
]);

export const createRagQuestionSchema = z.object({
  question: z.string().trim().min(1, "Question is required"),

  answer: z.string().trim().min(1, "Answer is required"),

  categories: z.array(ragQuestionCategorySchema).default([]),

  intent: ragQuestionIntentSchema.nullable().optional(),

  isPublished: z.boolean().optional(),
});

export const updateRagQuestionSchema = createRagQuestionSchema.partial();
