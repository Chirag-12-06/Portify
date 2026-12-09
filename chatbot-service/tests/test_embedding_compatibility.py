import torch
import torch.nn.functional as F

from transformers import AutoTokenizer, AutoModel
from app.services.embedding_service import embedding_service


MODEL_NAME = "sentence-transformers/paraphrase-MiniLM-L3-v2"

torch.set_num_threads(1)

texts = [
    "Portify is a personal portfolio platform.",
    "I developed a RAG chatbot using LangGraph.",
    "My projects include React, Node.js and PostgreSQL.",
    "I built a portfolio platform with React, Express, "
    "PostgreSQL, Prisma, LangChain and LangGraph. " * 20,
]


# OLD IMPLEMENTATION
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)
model = AutoModel.from_pretrained(MODEL_NAME)

model.eval()

encoded_input = tokenizer(
    texts,
    padding=True,
    truncation=True,
    max_length=256,
    return_tensors="pt",
)

with torch.inference_mode():
    model_output = model(**encoded_input)

    token_embeddings = model_output.last_hidden_state

    attention_mask = encoded_input["attention_mask"]
    mask = attention_mask.unsqueeze(-1).to(token_embeddings.dtype)

    summed_embeddings = (token_embeddings * mask).sum(dim=1)
    token_counts = mask.sum(dim=1).clamp(min=1e-9)

    old_embeddings = summed_embeddings / token_counts

    old_embeddings = F.normalize(
        old_embeddings,
        p=2,
        dim=1,
    )


# NEW IMPLEMENTATION
new_embeddings = embedding_service.generate_embeddings(texts)

new_embeddings = torch.tensor(new_embeddings)


# COMPARISON
similarities = F.cosine_similarity(
    old_embeddings,
    new_embeddings,
    dim=1,
)

print("Old dimensions:", old_embeddings.shape)
print("New dimensions:", new_embeddings.shape)

print("Cosine similarities:", similarities.tolist())

print("Minimum similarity:", similarities.min().item())

print(
    "Configured max sequence length:",
    embedding_service.embeddings._client.max_seq_length,
)
