import prisma from "../../../../../lib/prisma.js";

const TOP_K = 7;

/**
 * Semantic/vector search.
 * Used as the fallback when exact portfolio matching
 * cannot determine the relevant source.
 */
export async function searchSimilarChunks(queryEmbedding, limit = TOP_K) {
  if (!queryEmbedding || queryEmbedding.length !== 384) {
    throw new Error("Query embedding must contain 384 dimensions");
  }

  const vector = `[${queryEmbedding.join(",")}]`;

  const results = await prisma.$queryRaw`
    SELECT
      c.id,
      c."documentId",
      c.content,
      c."chunkIndex",
      d."sourceType",
      d."sourceId",
      d.title,
      1 - (c.embedding <=> ${vector}::vector) AS similarity
    FROM "RagChunk" c
    JOIN "RagDocument" d
      ON c."documentId" = d.id
    ORDER BY c.embedding <=> ${vector}::vector
    LIMIT ${limit};
  `;

  return results.map((result) => ({
    ...result,
    similarity: Number(result.similarity),
  }));
}

/**
 * Retrieve RAG chunks for a given source type.
 * If IDs are provided, retrieve only matching documents.
 * Otherwise, retrieve all documents of that source type.
 */
async function searchChunksBySourceType(sourceType, sourceIds = []) {
  return prisma.ragChunk.findMany({
    where: {
      document: {
        sourceType,

        ...(sourceIds.length > 0 && {
          sourceId: {
            in: sourceIds,
          },
        }),
      },
    },

    select: {
      id: true,
      documentId: true,
      content: true,
      chunkIndex: true,

      document: {
        select: {
          sourceType: true,
          sourceId: true,
          title: true,
        },
      },
    },

    orderBy: {
      chunkIndex: "asc",
    },
  });
}

/**
 * Retrieve project chunks.
 */
export async function searchChunksForProjects(projectIds = []) {
  return searchChunksBySourceType("PROJECT", projectIds);
}

/**
 * Retrieve certificate chunks.
 */
export async function searchChunksForCertificates(certificateIds = []) {
  return searchChunksBySourceType("CERTIFICATE", certificateIds);
}

/**
 * Retrieve Experience chunks.
 */
export async function searchChunksForExperiences(experienceIds = []) {
  return searchChunksBySourceType("EXPERIENCE", experienceIds);
}

/**
 * Find projects associated with the given skills,
 * then retrieve their RAG chunks.
 */
export async function searchChunksBySkillIds(skillIds, categories) {
  if (!skillIds || skillIds.length === 0) {
    return [];
  }

  const categoryConfig = {
    PROJECT: {
      model: prisma.project,
      relation: "skills",
      idField: "id",
      retrieveChunks: searchChunksForProjects,
    },

    CERTIFICATE: {
      model: prisma.certificate,
      relation: "skills",
      idField: "id",
      retrieveChunks: searchChunksForCertificates,
    },

    // Add more categories here later.
    // EXPERIENCE: { ... },
    // EDUCATION: { ... },
  };

  const results = await Promise.all(
    categories
      .filter((category) => categoryConfig[category])
      .map(async (category) => {
        const config = categoryConfig[category];

        const records = await config.model.findMany({
          where: {
            [config.relation]: {
              some: {
                skillId: {
                  in: skillIds,
                },
              },
            },
          },
          select: {
            [config.idField]: true,
          },
        });

        const ids = records.map((record) => record[config.idField]);

        return config.retrieveChunks(ids);
      }),
  );

  return results.flat();
}

/**
 * Find projects associated with the given technologies,
 * then retrieve their RAG chunks.
 */
export async function searchChunksByTechnologyIds(technologyIds, categories) {
  if (!technologyIds || technologyIds.length === 0) {
    return [];
  }

  const categoryConfig = {
    PROJECT: {
      model: prisma.project,
      relation: "techs",
      idField: "id",
      retrieveChunks: searchChunksForProjects,
    },

    // Add more categories here later.
    // EXPERIENCE: { ... },
    // EDUCATION: { ... },
  };

  const results = await Promise.all(
    categories
      .filter((category) => categoryConfig[category])
      .map(async (category) => {
        const config = categoryConfig[category];

        const records = await config.model.findMany({
          where: {
            [config.relation]: {
              some: {
                techId: {
                  in: technologyIds,
                },
              },
            },
          },
          select: {
            [config.idField]: true,
          },
        });

        const ids = records.map((record) => record[config.idField]);

        return config.retrieveChunks(ids);
      }),
  );

  return results.flat();
}
