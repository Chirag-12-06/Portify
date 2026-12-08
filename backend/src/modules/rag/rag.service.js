import prisma from "../../lib/prisma.js";
import { Prisma } from "@prisma/client";
import { generateEmbeddings } from "./services/core/indexing/embedding.service.js";

/**
 * Create a new Q&A entry.
 *
 * @param {Object} data
 * @param {string} data.question
 * @param {string} data.answer
 * @param {string[]} [data.categories=[]]
 * @param {"CATEGORY_SPECIFIC" | "CROSS_CATEGORY" | "BROAD" | null} [data.intent=null]
 * @param {number[]} data.embedding
 */

export async function createQuestion({
  question,
  answer,
  categories = [],
  intent = null,
}) {
  if (!question?.trim()) {
    throw new Error("Question is required");
  }

  if (!answer?.trim()) {
    throw new Error("Answer is required");
  }

  const normalizedQuestion = question.trim();

  // Generate embedding from the question
  const embeddings = await generateEmbeddings([normalizedQuestion]);
  const embedding = embeddings[0];

  if (
    !Array.isArray(embedding) ||
    embedding.length !== 384 ||
    !embedding.every(Number.isFinite)
  ) {
    throw new Error("Failed to generate a valid question embedding");
  }

  // Convert embedding array to PostgreSQL vector format
  const vector = `[${embedding.join(",")}]`;

  // Prepare PostgreSQL enum array
  const categoriesSql =
    categories.length > 0
      ? Prisma.sql`ARRAY[${Prisma.join(categories)}]::"RagQuestionCategory"[]`
      : Prisma.sql`ARRAY[]::"RagQuestionCategory"[]`;

  // Insert question and embedding using raw SQL
  const [createdQuestion] = await prisma.$queryRaw`
    INSERT INTO "RagQuestion" (
      "id",
      "question",
      "answer",
      "embedding",
      "categories",
      "intent",
      "isPublished",
      "createdAt",
      "updatedAt"
    )
    VALUES (
      gen_random_uuid()::text,
      ${normalizedQuestion},
      ${answer.trim()},
      ${vector}::vector,
      ${categoriesSql},
      ${intent}::"RagQuestionIntent",
      true,
      NOW(),
      NOW()
    )
    RETURNING
      "id",
      "question",
      "answer",
      "categories",
      "intent",
      "isPublished",
      "createdAt",
      "updatedAt"
  `;

  return createdQuestion;
}

/**
 * Fetch all Q&A entries.
 */
export async function getQuestions() {
  return prisma.ragQuestion.findMany({
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      question: true,
      answer: true,
      intent: true,
      categories: true,
      isPublished: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

/**
 * Fetch a single Q&A entry by ID.
 */
export async function getQuestionById(id) {
  return prisma.ragQuestion.findUnique({
    where: { id },
  });
}

/**
 * Update an existing Q&A entry.
 */
export async function updateQuestion(id, data) {
  const existingQuestion = await prisma.ragQuestion.findUnique({
    where: { id },
  });

  if (!existingQuestion) {
    throw new Error("Question not found");
  }

  let embedding = null;

  if (data.question !== undefined) {
    const normalizedQuestion = data.question.trim();

    if (!normalizedQuestion) {
      throw new Error("Question is required");
    }

    const embeddings = await generateEmbeddings([normalizedQuestion]);
    embedding = embeddings[0];

    if (
      !Array.isArray(embedding) ||
      embedding.length !== 384 ||
      !embedding.every(Number.isFinite)
    ) {
      throw new Error("Failed to generate a valid question embedding");
    }
  }

  // Prepare categories update only when provided
  const categoriesSql =
    data.categories !== undefined
      ? data.categories.length > 0
        ? Prisma.sql`ARRAY[${Prisma.join(data.categories)}]::"RagQuestionCategory"[]`
        : Prisma.sql`ARRAY[]::"RagQuestionCategory"[]`
      : Prisma.sql`"categories"`;

  // Allow intent to explicitly become NULL
  const intentSql =
    data.intent !== undefined
      ? Prisma.sql`${data.intent}::"RagQuestionIntent"`
      : Prisma.sql`"intent"`;

  // Validate answer before executing the query
  if (data.answer !== undefined) {
    if (typeof data.answer !== "string" || !data.answer.trim()) {
      throw new Error("Answer is required");
    }
  }

  const updatedQuestions = await prisma.$queryRaw`
  UPDATE "RagQuestion"
  SET
    "question" = COALESCE(
      ${data.question !== undefined ? data.question.trim() : null},
      "question"
    ),
    "answer" = COALESCE(
      ${data.answer !== undefined ? data.answer.trim() : null},
      "answer"
    ),
    "categories" = ${categoriesSql},
    "intent" = ${intentSql},
    "isPublished" = COALESCE(
      ${data.isPublished !== undefined ? data.isPublished : null},
      "isPublished"
    ),
    "embedding" = COALESCE(
      ${embedding ? `[${embedding.join(",")}]` : null}::vector,
      "embedding"
    ),
    "updatedAt" = NOW()
  WHERE "id" = ${id}
  RETURNING
    "id",
    "question",
    "answer",
    "categories",
    "intent",
    "isPublished",
    "createdAt",
    "updatedAt"
`;

  if (!updatedQuestions.length) {
    throw new Error("Question not found");
  }

  return updatedQuestions[0];
}

/**
 * Delete a Q&A entry.
 */
export async function deleteQuestion(id) {
  return prisma.ragQuestion.delete({
    where: { id },
  });
}
