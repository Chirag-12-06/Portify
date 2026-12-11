from app.graph.state import ChatState

from app.services.embedding_service import embedding_service
from app.services.qna_cache_service import lookup_qna_cache


def generate_embedding_node(state: ChatState) -> dict:

    question = state["question"]

    embedding = embedding_service.generate_query_embedding(question)

    return {
        "query_embedding": embedding
    }


def check_cache_node(state: ChatState) -> dict:

    result = lookup_qna_cache(state["query_embedding"])

    updates = {
        "cache_status": result["status"],
        "cached": result.get("cached", False),
        "persistence_action": result.get("persistenceAction", "NONE"),
    }

    # Cache HIT
    if result["status"] == "HIT":
        updates.update({
            "answer": result["answer"],
            "source": "QNA",
        })

    # Cache EXPIRED
    elif result["status"] == "EXPIRED":
        updates.update({
            "matched_qa_id": str(result["qnaId"]),
            "matched_qa_question": result["matchedQuestion"],
            "qa_match_score": result["similarity"],
        })

    return updates
