from langchain_openai import ChatOpenAI

from app.config.settings import settings


class LLMService:
    def __init__(self):
        self.llm = ChatOpenAI(
            model="gpt-4o-mini",
            temperature=0,
            api_key=settings.OPENAI_API_KEY,
        )

    def generate_answer(
        self,
        question: str,
        context: list[dict],
    ) -> str:

        if not context:
            return "I couldn't find enough information in the portfolio to answer that question."

        formatted_context = "\n\n".join(
            [
                f"""
                Source: {item['sourceType']}
                Title: {item['title']}
                Content: {item['content']}
                """
                for item in context
            ]
        )

        prompt = f"""
        You are a portfolio assistant.

        Answer the user's question using ONLY the provided context.

        Instructions:
        - Do not invent information.
        - If the context does not contain the answer, say so.
        - Keep the answer clear and concise.
        - Do not mention internal retrieval or embedding processes.
        - Use relevant technical details when answering technical questions.

        Context:
        {formatted_context}

        User question:
        {question}
        """

        response = self.llm.invoke(prompt)

        return response.content


llm_service = LLMService()