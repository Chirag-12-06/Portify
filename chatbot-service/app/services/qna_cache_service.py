from datetime import datetime, timedelta, timezone

from psycopg.rows import dict_row

from app.config.database import get_db_connection


SIMILARITY_THRESHOLD = 0.85
CACHE_TTL_DAYS = 90


def lookup_qna_cache(query_embedding: list[float]) -> dict:
    """
    Find a semantically similar published Q&A.

    Returns:
        HIT: Existing answer is still valid.
        EXPIRED: Matching answer needs refreshing.
        MISS: No sufficiently similar question exists.
    """

    if not query_embedding:
        raise ValueError("Query embedding cannot be empty")

    if len(query_embedding) != 384:
        raise ValueError("Query embedding must contain 384 dimensions")

    embedding_vector = (
        f"[{','.join(str(float(value)) for value in query_embedding)}]"
    )

    query = """
        SELECT
            "id",
            "question",
            "answer",
            "categories",
            "intent",
            "updatedAt",
            1 - ("embedding" <=> %s::vector) AS similarity

        FROM "RagQuestion"

        WHERE
            "isPublished" = TRUE
            AND "embedding" IS NOT NULL

        ORDER BY "embedding" <=> %s::vector

        LIMIT 1
    """

    with get_db_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cursor:
            cursor.execute(
                query,
                (embedding_vector, embedding_vector),
            )

            matched_question = cursor.fetchone()

    # No published Q&A records found.
    if not matched_question:
        return {
            "status": "MISS",
            "persistenceAction": "CREATE",
        }

    similarity = float(matched_question["similarity"])

    # Best match does not meet the similarity threshold.
    if similarity < SIMILARITY_THRESHOLD:
        return {
            "status": "MISS",
            "persistenceAction": "CREATE",
        }

    updated_at = matched_question["updatedAt"]

    # Handle timezone-aware and naive timestamps.
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)

    is_expired = (
        now - updated_at >= timedelta(days=CACHE_TTL_DAYS)
    )

    # Matching Q&A exists but has expired.
    if is_expired:
        return {
            "status": "EXPIRED",
            "cached": False,
            "persistenceAction": "UPDATE",
            "qnaId": matched_question["id"],
            "matchedQuestion": matched_question["question"],
            "similarity": similarity,
        }

    # Matching Q&A exists and is still valid.
    return {
        "status": "HIT",
        "cached": True,
        "persistenceAction": "NONE",
        "answer": matched_question["answer"],
        "source": "QNA",
        "similarity": similarity,
    }