from config import config
from langchain.chat_models import init_chat_model
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.runnables import RunnableLambda
from langchain_core.output_parsers import StrOutputParser
from langchain_core.documents import Document
from operator import itemgetter
import re

GROQ_API_KEY = config.GROQ_API_KEY
llm = init_chat_model(
        temperature=0.7,
        model="qwen/qwen3-32b",
        model_provider="groq"
    )
parser = StrOutputParser()
_THINK_RE = re.compile(r"(?is)<think>.*?</think>\s*")


def _strip_think(text: str) -> str:
    """Remove model reasoning blocks like <think>...</think> from the final output."""
    if not text:
        return ""
    return _THINK_RE.sub("", str(text)).strip()

def _format_context(context) -> str:
    """Convert a list of Documents (or a raw string) into prompt-ready text."""
    if context is None:
        return ""
    if isinstance(context, str):
        return context
    if isinstance(context, list):
        parts = []
        for d in context:
            if isinstance(d, Document):
                parts.append(d.page_content)
            else:
                parts.append(str(d))
        return "\n\n---\n\n".join(parts)
    return str(context)


def create_rag_chain():
    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            "Use the following transcript excerpts to answer the question. "
            "If not in the transcript, say 'I don't know'. "
            "Do NOT output any internal reasoning or <think> tags—only the final answer. "
            "{context}",
        ),
        ("human", "{input}"),
    ])

    # Expects input: {"input": str, "context": list[Document] | str, "chat_history": str}
    chain = (
        {
            "input": itemgetter("input"),
            "context": RunnableLambda(lambda x: _format_context(x.get("context"))),
            "chat_history": RunnableLambda(lambda x: str(x.get("chat_history") or "")),
        }
        | prompt
        | llm
        | parser
        | RunnableLambda(_strip_think)
    )
    return chain
