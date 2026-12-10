from psycopg.rows import dict_row

from app.config.database import get_db_connection


def retrieve_chunks(
    entities: dict[str, list[str]],
    query_embedding: list[float],
    limit: int = 5,
) -> list[dict]:

    if not entities:
        return []

    if len(query_embedding) != 384:
        raise ValueError("Query embedding must contain 384 dimensions")

    embedding_vector = (
        f"[{','.join(str(float(value)) for value in query_embedding)}]"
    )

    conditions = []
    params = []

    for source_type, source_ids in entities.items():
        if not source_ids:
            continue

        conditions.append(
            '(d."sourceType" = %s AND d."sourceId" = ANY(%s))'
        )
        params.extend([source_type, source_ids])

    if not conditions:
        return []

    query = f"""
        SELECT
            c."id",
            c."content",
            c."chunkIndex",
            d."sourceType",
            d."sourceId",
            d."title",
            1 - (c."embedding" <=> %s::vector) AS similarity
        FROM "RagChunk" c
        JOIN "RagDocument" d
            ON d."id" = c."documentId"
        WHERE
            c."embedding" IS NOT NULL
            AND ({" OR ".join(conditions)})
        ORDER BY c."embedding" <=> %s::vector
        LIMIT %s
    """

    params = [embedding_vector, *params, embedding_vector, limit]

    with get_db_connection() as conn:
        with conn.cursor(row_factory=dict_row) as cursor:
            cursor.execute(query, params)
            return cursor.fetchall()