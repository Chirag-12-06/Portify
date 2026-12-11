from typing import Literal
from pydantic import BaseModel, Field


RagQuestionCategory = Literal[
    "PROJECT",
    "EXPERIENCE",
    "CERTIFICATE",
    "EDUCATION",
    "PROFILE",
    "GITHUB",
    "LEETCODE",
]

RagQuestionIntent = Literal[
    "CATEGORY_SPECIFIC",
    "CROSS_CATEGORY",
    "BROAD",
]


class QuestionClassification(BaseModel):

    intent: RagQuestionIntent = Field(
        description="The overall intent of the user's question."
    )

    categories: list[RagQuestionCategory] = Field(
        description="All relevant portfolio categories."
    )


CLASSIFICATION_PROMPT = """
You are a question classification system for a developer's portfolio.

Analyze the user's question and identify its intent and relevant categories.

Available categories:

- PROJECT: Projects, implementations, technologies, architecture and features.
- EXPERIENCE: Internships and professional experience.
- CERTIFICATE: Certifications and completed courses.
- EDUCATION: Academic background, degrees and education.
- PROFILE: General personal and professional profile information.
- GITHUB: GitHub repositories, contributions and activity.
- LEETCODE: LeetCode problems, statistics, ratings and coding activity.

Intent rules:

1. CATEGORY_SPECIFIC:
   The question relates to exactly one category.

2. CROSS_CATEGORY:
   The question explicitly involves multiple categories.

3. BROAD:
   The question asks for an overall portfolio overview or general
   information spanning the portfolio without focusing on specific categories.

Additional rules:

- Return all relevant categories.
- Do not invent categories.
- Do not identify specific entity IDs.
- GitHub and LeetCode are dynamic data sources.
- Entity identification and data retrieval happen separately.
- For a broad portfolio overview, include all relevant categories.
"""
