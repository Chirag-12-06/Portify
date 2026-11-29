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
  const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(^|\\s)${escapedTerm}(?=\\s|$)`);

  return regex.test(question);
}

function detectIntent(question, matchedSkills = [], matchedTechnologies = []) {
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

  const categories = Object.entries(categoryKeywords)
    .filter(([category, keywords]) =>
      keywords.some((keyword) => containsTerm(text, normalize(keyword))),
    )
    .map(([category]) => category);

  let intent;

  if (categories.length > 0) {
    intent = "CATEGORY_SPECIFIC";
  } else if (matchedSkills.length > 0 || matchedTechnologies.length > 0) {
    intent = "CROSS_CATEGORY";
  } else {
    intent = "BROAD";
  }

  return {
    categories,
    intent,
  };
}

export async function matchTerms(question) {
  const normalizedQuestion = normalize(question);

  const [skills, technologies, projects] = await Promise.all([
    prisma.skill.findMany({
      select: { id: true, name: true },
    }),

    prisma.tech.findMany({
      select: { id: true, name: true },
    }),

    prisma.project.findMany({
      select: { id: true, title: true },
    }),
  ]);

  const matchedSkills = skills.filter((skill) =>
    containsTerm(normalizedQuestion, normalize(skill.name)),
  );

  const matchedTechnologies = technologies.filter((tech) =>
    containsTerm(normalizedQuestion, normalize(tech.name)),
  );

  const matchedProjects = projects.filter((project) =>
    containsTerm(normalizedQuestion, normalize(project.title)),
  );

  const classification = detectIntent(question, matchedSkills, matchedTechnologies);

  return {
    categories: classification.categories,
    intent: classification.intent,
    skills: matchedSkills,
    technologies: matchedTechnologies,
    projects: matchedProjects,
  };
}
