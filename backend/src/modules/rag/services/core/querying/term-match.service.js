import prisma from "../../../../../lib/prisma.js";
import Keywords from "../../keywords/keywords.json" with { type: "json" };

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsTerm(question, term) {
  const normalizedTerm = normalize(term);

  if (!normalizedTerm) return false;

  const escapedTerm = normalizedTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const regex = new RegExp(`(^|\\s)${escapedTerm}(?=\\s|$)`);

  return regex.test(question);
}

function detectIntent(
  question,
  matchedSkills = [],
  matchedTechnologies = [],
  entities = {},
) {
  const text = normalize(question);

  const categoryKeywords = {
    GITHUB: Keywords.github,
    LEETCODE: Keywords.leetcode,
    PROJECT: Keywords.project,
    CERTIFICATE: Keywords.certificate,
    EXPERIENCE: Keywords.experience,
    EDUCATION: Keywords.education,
    PROFILE: Keywords.profile,
  };

  // Detect categories through question keywords.
  const categories = Object.entries(categoryKeywords)
    .filter(([category, keywords]) =>
      keywords.some((keyword) => containsTerm(text, keyword)),
    )
    .map(([category]) => category);

  // Also infer categories from matched entities.
  if (entities.projectIds.length > 0) {
    categories.push("PROJECT");
  }

  if (entities.certificateIds.length > 0) {
    categories.push("CERTIFICATE");
  }

  if (entities.experienceIds.length > 0) {
    categories.push("EXPERIENCE");
  }

  const uniqueCategories = [...new Set(categories)];

  let intent;

  if (uniqueCategories.length > 0) {
    intent = "CATEGORY_SPECIFIC";
  } else if (matchedSkills.length > 0 || matchedTechnologies.length > 0) {
    intent = "CROSS_CATEGORY";
  } else {
    intent = "BROAD";
  }

  return {
    categories: uniqueCategories,
    intent,
  };
}

export async function matchTerms(question) {
  const normalizedQuestion = normalize(question);

  const [skills, technologies, projects, certificates, experiences] =
    await Promise.all([
      prisma.skill.findMany({
        select: {
          id: true,
          name: true,
        },
      }),

      prisma.tech.findMany({
        select: {
          id: true,
          name: true,
        },
      }),

      prisma.project.findMany({
        select: {
          id: true,
          title: true,
        },
      }),

      prisma.certificate.findMany({
        select: {
          id: true,
          title: true,
          issuer: {
            select: {
              name: true,
            },
          },
        },
      }),

      prisma.experience.findMany({
        select: {
          id: true,
          company: true,
          role: true,
        },
      }),
    ]);

  // Match skills.
  const matchedSkills = skills.filter((skill) =>
    containsTerm(normalizedQuestion, skill.name),
  );

  // Match technologies.
  const matchedTechnologies = technologies.filter((tech) =>
    containsTerm(normalizedQuestion, tech.name),
  );

  // Match projects by title.
  const projectIds = projects
    .filter((project) => containsTerm(normalizedQuestion, project.title))
    .map((project) => project.id);

  // Match certificates by title or issuer.
  const certificateIds = certificates
    .filter(
      (certificate) =>
        containsTerm(normalizedQuestion, certificate.title) ||
        containsTerm(normalizedQuestion, certificate.issuer.name),
    )
    .map((certificate) => certificate.id);

  // Match experiences by company or role.
  const experienceIds = experiences
    .filter(
      (experience) =>
        containsTerm(normalizedQuestion, experience.company) ||
        containsTerm(normalizedQuestion, experience.role),
    )
    .map((experience) => experience.id);

  const entities = {
    projectIds,
    certificateIds,
    experienceIds,
  };

  const classification = detectIntent(
    question,
    matchedSkills,
    matchedTechnologies,
    entities,
  );

  return {
    categories: classification.categories,
    intent: classification.intent,

    entities,

    skills: matchedSkills,
    technologies: matchedTechnologies,
  };
}
