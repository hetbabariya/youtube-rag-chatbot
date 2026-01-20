from fastapi import APIRouter, HTTPException
from vectorstore.chroma import create_chroma_vectorstore, load_chroma_vectorstore
from chains.rag_chain import create_rag_chain
from loaders.youtube import load_transcript
from chunking.splitter import apply_chunking
from schemas.chat import IngestRequest, AskRequest, AskResponse

router = APIRouter()

# Keep last-used vectorstore in module scope for speed.
vectorstore = None
current_video_id = None


@router.post("/ingest")
async def ingest(payload: IngestRequest):
    global vectorstore, current_video_id
    transcript = load_transcript(payload.video_id, payload.language)
    chunks = apply_chunking(transcript)
    vectorstore = create_chroma_vectorstore(payload.video_id, chunks, language=payload.language, reset=True)
    if vectorstore is None:
        raise HTTPException(status_code=500, detail="Failed to build vectorstore")
    current_video_id = payload.video_id
    return {"message": "Ingested successfully"}


@router.post("/ask")
async def ask(payload: AskRequest) -> AskResponse:
    global vectorstore, current_video_id
    if vectorstore is None or current_video_id != payload.video_id:
        # Server restarted, or user switched videos: load the right persisted collection from disk
        vectorstore = load_chroma_vectorstore(payload.video_id, payload.language)
        current_video_id = payload.video_id

    # If the collection exists but is empty, we still can't answer anything useful
    try:
        if vectorstore._collection.count() == 0:  # noqa: SLF001 (library internals)
            raise HTTPException(status_code=400, detail="Vectorstore is empty. Ingest first.")
    except HTTPException:
        raise
    except Exception:
        # If count isn't available for some reason, fall back to attempting search
        pass

    rag_chain = create_rag_chain()
    context = vectorstore.similarity_search(payload.question, k=5)
    history_text = "\n".join(
        [
            f"{'User' if m.role == 'user' else 'Assistant'}: {m.content}"
            for m in (payload.chat_history or [])
        ]
    )
    response = rag_chain.invoke(
        {"input": payload.question, "context": context, "chat_history": history_text}
    )
    return AskResponse(response=str(response))
