from typing import TypedDict


class ChatState(TypedDict, total=False):

    # Original user question
    question: str

    # Query embedding
    query_embedding: list[float]

    # Q&A cache matching
    matched_qa_id: str
    matched_qa_question: str
    matched_qa_answer: str
    matched_qa_intent: str
    matched_qa_categories: list[str]
    qa_match_score: float

    # Cache status
    cache_status: str
    cached: bool

    # Final routing information
    intent: str
    categories: list[str]

    # Identified entities: source type -> entity IDs
    entities: dict[str, list[str]]

    # Retrieved information from RAG
    retrieved_context: list[dict]

    # Final response
    answer: str
    source: str

    # Node backend persistence instructions
    persistence_action: str
    qna_id: str | None