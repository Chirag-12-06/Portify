from enum import Enum

from pydantic import BaseModel, Field


class ChatCategory(str, Enum):
    PROJECT = "PROJECT"
    EXPERIENCE = "EXPERIENCE"
    CERTIFICATE = "CERTIFICATE"
    EDUCATION = "EDUCATION"
    PROFILE = "PROFILE"
    GITHUB = "GITHUB"
    LEETCODE = "LEETCODE"


class ChatIntent(str, Enum):
    CATEGORY_SPECIFIC = "CATEGORY_SPECIFIC"
    CROSS_CATEGORY = "CROSS_CATEGORY"
    BROAD = "BROAD"


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


class ChatResponse(BaseModel):
    answer: str
    intent: ChatIntent
    categories: list[ChatCategory] = Field(default_factory=list)