from langchain_chroma import Chroma
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.documents import Document
import re
import chromadb

PERSIST_DIRECTORY = "chroma_db"
EMBEDDING_MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"


def _collection_name_for_video(video_id: str, language: str = "en") -> str:
    """Collection key is per video and language to avoid mixing transcripts."""
    safe_vid = re.sub(r"[^a-zA-Z0-9_-]", "_", str(video_id))
    safe_lang = re.sub(r"[^a-zA-Z0-9_-]", "_", str(language or "en"))
    return f"yt_{safe_vid}_{safe_lang}"


def load_chroma_vectorstore(video_id: str, language: str = "en"):
    """
    Load an existing persisted Chroma collection (if present).
    If the directory/collection doesn't exist yet, Chroma will create it empty.
    """
    embedding = HuggingFaceEmbeddings(model_name=EMBEDDING_MODEL_NAME)
    return Chroma(
        collection_name=_collection_name_for_video(video_id, language),
        embedding_function=embedding,
        persist_directory=PERSIST_DIRECTORY,
    )


def create_chroma_vectorstore(video_id: str, documents, language: str = "en", reset: bool = True):
    try:
        if reset:
            # Delete the prior collection for this video so switching videos doesn't mix embeddings.
            client = chromadb.PersistentClient(path=PERSIST_DIRECTORY)
            name = _collection_name_for_video(video_id, language)
            try:
                client.delete_collection(name)
            except Exception:
                # Collection may not exist yet; that's fine.
                pass

        vectorstore = load_chroma_vectorstore(video_id, language)
        # Chroma expects a sequence of langchain Document objects, not raw strings
        formatted_docs = [
            doc if isinstance(doc, Document) else Document(page_content=str(doc))
            for doc in documents
        ]
        vectorstore.add_documents(formatted_docs)
        return vectorstore
    except Exception as e:
        print(f"Error creating chroma vectorstore: {e}")
        return None
