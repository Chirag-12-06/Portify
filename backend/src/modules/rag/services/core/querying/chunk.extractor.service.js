import {
  searchSimilarChunks,
  searchChunksForProjects,
  searchChunksForCertificates,
  searchChunksForExperiences,
  searchChunksBySkillIds,
  searchChunksByTechnologyIds,
} from "./chunk.search.service.js";

import { generateEmbeddings } from "../indexing/embedding.service.js";

export async function chunksExtractor(matches, question) {
  const {
    categories,
    intent,
    skills,
    technologies,
    projects,
    certificates = [],
    experiences = [],
  } = matches;

  let chunks = [];

  const skillIds = skills.map((skill) => skill.id);
  const technologyIds = technologies.map((tech) => tech.id);

  // Helper to merge results without duplicate chunks
  function mergeChunks(newChunks) {
    const existingIds = new Set(chunks.map((chunk) => chunk.id));

    for (const chunk of newChunks) {
      if (!existingIds.has(chunk.id)) {
        chunks.push(chunk);
        existingIds.add(chunk.id);
      }
    }
  }

  // 1. Explicit project intent
  if (intent.project) {
    const projectIds = projects.map((project) => project.id);
    const projectChunks = await searchChunksForProjects(projectIds);
    mergeChunks(projectChunks);
  }

  // 2. Explicit certificate intent
  if (intent.certificate) {
    const certificateIds = certificates.map((certificate) => certificate.id);
    const certificateChunks = await searchChunksForCertificates(certificateIds);
    mergeChunks(certificateChunks);
  }

  // 3. Explicit experience intent
  if (intent.experience) {
    const experienceIds = experiences.map((experience) => experience.id);
    const experienceChunks = await searchChunksForExperiences(experienceIds);
    mergeChunks(experienceChunks);
  }

  // 4. General intent with matched entities
  if (intent.general) {
    if (skillIds.length > 0 || technologyIds.length > 0) {
      const [projectChunks, certificateChunks] = await Promise.all([
        skillIds.length > 0
          ? searchChunksBySkillIds(skillIds, categories)
          : Promise.resolve([]),

        skillIds.length > 0
          ? searchChunksByCertificateSkillIds(skillIds)
          : Promise.resolve([]),
      ]);

      mergeChunks(projectChunks);
      mergeChunks(certificateChunks);

      if (technologyIds.length > 0) {
        const technologyChunks =
          await searchChunksByTechnologyIds(technologyIds);

        mergeChunks(technologyChunks);
      }
    }
  }

  // 5. Semantic fallback
  if (chunks.length === 0) {
    const [queryEmbedding] = await generateEmbeddings([question]);

    chunks = await searchSimilarChunks(queryEmbedding, 5);
  }

  return chunks;
}
