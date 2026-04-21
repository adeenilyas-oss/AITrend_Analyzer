"""
Local embedding API (sentence-transformers all-MiniLM-L6-v2, 384 dims).
Next.js /api/ask calls this so query vectors match ingested post embeddings.

Run: uvicorn embedding_api:app --host 127.0.0.1 --port 8765
"""

import os
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer

load_dotenv()

MODEL_NAME = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")
EXPECTED_SECRET = os.getenv("EMBEDDING_SERVICE_SECRET", "")

_model: Optional[SentenceTransformer] = None
app = FastAPI(title="Embedding service", version="1.0.0")


def get_model() -> SentenceTransformer:
    global _model
    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)
    return _model


class EmbeddingsRequest(BaseModel):
    input: str = Field(..., min_length=1, max_length=8000)


def _auth_ok(authorization: Optional[str]) -> bool:
    if not EXPECTED_SECRET:
        return True
    if not authorization or not authorization.startswith("Bearer "):
        return False
    return authorization.removeprefix("Bearer ").strip() == EXPECTED_SECRET


@app.get("/health")
def health():
    return {"ok": True, "model": MODEL_NAME, "dims": 384}


@app.post("/v1/embeddings")
def embeddings(body: EmbeddingsRequest, authorization: Optional[str] = Header(default=None)):
    if not _auth_ok(authorization):
        raise HTTPException(status_code=401, detail="Unauthorized")

    text = body.input.strip()[:8000]
    model = get_model()
    vec = model.encode(text, convert_to_numpy=True)
    embedding: List[float] = vec.tolist()
    if len(embedding) != 384:
        raise HTTPException(status_code=500, detail=f"Unexpected dims: {len(embedding)}")

    return {
        "object": "list",
        "model": MODEL_NAME,
        "data": [{"object": "embedding", "embedding": embedding, "index": 0}],
    }
