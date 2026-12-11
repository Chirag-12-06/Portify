from app.graph.state import ChatState


def route_after_cache_check(state: ChatState) -> str:
    """
    Decide whether to return a cached answer
    or continue with RAG.
    """

    if state.get("cache_status") == "HIT":
        return "return_answer"

    return "classify_question"
