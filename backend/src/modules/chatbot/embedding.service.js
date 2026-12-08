const CHATBOT_SERVICE_URL = process.env.CHATBOT_SERVICE_URL;

export async function generateEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }

  if (!CHATBOT_SERVICE_URL) {
    throw new Error("CHATBOT_SERVICE_URL is not configured");
  }

  const response = await fetch(
    `${CHATBOT_SERVICE_URL}/embeddings`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ texts }),
      signal: AbortSignal.timeout(30000),
    }
  );

  if (!response.ok) {
    const error = await response.text();

    throw new Error(
      `Chatbot embedding service failed: ${response.status} ${error}`
    );
  }

  const data = await response.json();
  const embeddings = data.embeddings;

  if (
    !Array.isArray(embeddings) ||
    embeddings.length !== texts.length ||
    embeddings.some(
      vector =>
        !Array.isArray(vector) ||
        vector.length !== 384 ||
        !vector.every(Number.isFinite)
    )
  ) {
    throw new Error("Invalid embeddings received from chatbot service");
  }

  return embeddings;
}