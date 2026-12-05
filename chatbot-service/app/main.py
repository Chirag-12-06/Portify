from fastapi import FastAPI

app = FastAPI(
    title="Portify Chatbot Service",
    description="LangGraph-powered RAG chatbot",
    version="1.0.0"
)

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "chatbot-service"
    }