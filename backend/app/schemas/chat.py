from pydantic import BaseModel, Field
from typing import Literal


class IngestRequest(BaseModel):
    video_id: str = Field(..., min_length=3)
    language: str = Field("en", min_length=2, max_length=5)


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1)


class AskRequest(BaseModel):
    video_id: str = Field(..., min_length=3)
    question: str = Field(..., min_length=1)
    chat_history: list[ChatHistoryItem] = Field(default_factory=list)
    language: str = Field("en", min_length=2, max_length=5)


class AskResponse(BaseModel):
    response: str
