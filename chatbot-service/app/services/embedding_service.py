import torch
from langchain_huggingface import HuggingFaceEmbeddings


class EmbeddingService:
    def __init__(self):
        torch.set_num_threads(1)

        self.embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/paraphrase-MiniLM-L3-v2",
            model_kwargs={
                "device": "cpu"
            },
            encode_kwargs={
                "normalize_embeddings": True,
                "batch_size": 4,
            },
        )

        # Preserve the old tokenizer's maximum sequence length.
        self.embeddings._client.max_seq_length = 256

    def generate_embeddings(self, texts: list[str]):
        if not texts:
            return []

        return self.embeddings.embed_documents(texts)

    def generate_query_embedding(self, text: str):
        return self.embeddings.embed_query(text)


embedding_service = EmbeddingService()