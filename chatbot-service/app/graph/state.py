from typing import TypedDict

class ChatState(TypedDict, total=False):

    # Original user question
    question: str

    # Matched predefined Q&A
    matched_qa_id: str
    matched_qa_question: str
    matched_qa_answer: str
    matched_qa_intent: str
    matched_qa_categories: list[str]
    qa_match_score: float

    # Final routing information
    intent: str
    categories: list[str]

    # Retrieved information from RAG
    retrieved_context: list[str]

    # Final response
    answer: str