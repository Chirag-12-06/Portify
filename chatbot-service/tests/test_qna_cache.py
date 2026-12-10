from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from app.config.database import connect_database, close_database
from app.services.embedding_service import embedding_service
from app.services.qna_cache_service import lookup_qna_cache


def test_cache_miss():
    print("\n========== CACHE MISS ==========")

    question = "What is the capital of Japan?"

    embedding = embedding_service.generate_query_embedding(question)

    result = lookup_qna_cache(embedding)

    print(result)

    assert result["status"] == "MISS"
    assert result["persistenceAction"] == "CREATE"

    print("MISS test passed!")


def test_cache_hit():
    print("\n========== CACHE HIT ==========")

    question = "Which projects use React?"

    embedding = embedding_service.generate_query_embedding(question)

    result = lookup_qna_cache(embedding)

    print(result)

    assert result["status"] == "HIT"
    assert result["cached"] is True
    assert result["persistenceAction"] == "NONE"

    print("HIT test passed!")

CACHE_TTL_DAYS=9

def is_cache_expired(updated_at: datetime) -> bool:
    if updated_at.tzinfo is None:
        updated_at = updated_at.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)

    return now - updated_at >= timedelta(days=CACHE_TTL_DAYS)

def test_cache_expired():
    print("\n========== CACHE EXPIRED ==========")

    question = "Which projects use React?"

    embedding = embedding_service.generate_query_embedding(question)

    result = lookup_qna_cache(embedding)

    print(result)

    assert result["status"] == "EXPIRED"
    assert result["cached"] is False
    assert result["persistenceAction"] == "UPDATE"
    assert result["qnaId"] is not None

    print("EXPIRED test passed!")

def main():
    try:
        connect_database()

        # test_cache_miss()
        # test_cache_hit()
        test_cache_expired()

        print("\nAll cache tests passed!")

    finally:
        close_database()


if __name__ == "__main__":
    main()