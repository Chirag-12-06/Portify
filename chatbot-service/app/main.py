from fastapi import FastAPI

from app.schemas.chat import ChatRequest, ChatResponse

app = FastAPI(
    title="Portify Chatbot Service",
    description="LangChain and LangGraph powered chatbot service",
    version="1.0.0"
)


@app.get("/health")
def health():
    return {
        "status": "running",
        "service": "portify-chatbot"
    }


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    question = request.question.strip()

    if not question:
        from fastapi import HTTPException
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty"
        )

    # Temporary response until LangGraph is integrated.
    return ChatResponse(
        answer="Chatbot workflow is not implemented yet.",
        intent="BROAD",
        categories=[]
    )