"""
Push normalized post dicts to Supabase `posts` (384-d embeddings via sentence-transformers).
Used by linkedin_post_extractor, twitter_post_extractor, youtube_scrape.

Requires in .env (no spaces around =):
  NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL
  SUPABASE_SERVICE_ROLE_KEY (recommended; bypasses RLS) or SUPABASE_KEY / anon as fallback
"""

from __future__ import annotations

import os
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from supabase import create_client, Client

load_dotenv()

_MODEL: Optional[SentenceTransformer] = None
_CLIENT: Optional[Client] = None


def _strip(*keys: str) -> Optional[str]:
    for key in keys:
        raw = os.getenv(key)
        if raw is None:
            continue
        v = str(raw).strip()
        if v:
            return v
    return None


def _get_client() -> Client:
    global _CLIENT
    if _CLIENT is not None:
        return _CLIENT
    url = _strip("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL")
    key = _strip("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_KEY", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise RuntimeError(
            "Missing Supabase URL or key. Set NEXT_PUBLIC_SUPABASE_URL (or SUPABASE_URL) and "
            "SUPABASE_SERVICE_ROLE_KEY (recommended for inserts under RLS)."
        )
    _CLIENT = create_client(url, key)
    return _CLIENT


def _get_model() -> SentenceTransformer:
    global _MODEL
    if _MODEL is None:
        _MODEL = SentenceTransformer("all-MiniLM-L6-v2")
    return _MODEL


def _embed(text: str) -> List[float]:
    text = (text or "")[:512]
    vec = _get_model().encode(text, convert_to_numpy=True)
    return vec.tolist()


def push_posts(posts: List[Dict[str, Any]]) -> None:
    """Upsert rows with url; insert rows without url. Expects platform, source, content, posted_at, optional url."""
    if not posts:
        return

    rows: List[Dict[str, Any]] = []
    for p in posts:
        platform = str(p.get("platform", "")).lower().strip()
        source = str(p.get("source", "")).strip()
        content = str(p.get("content", "")).strip()
        posted_at = str(p.get("posted_at", "")).strip()
        url = p.get("url")
        url = str(url).strip() if url else None
        if not platform or platform not in ("twitter", "linkedin", "youtube"):
            continue
        if not source or not content or not posted_at:
            continue
        rows.append(
            {
                "platform": platform,
                "source": source,
                "content": content,
                "posted_at": posted_at,
                "url": url if url else None,
                "embedding": _embed(content),
            }
        )

    if not rows:
        print("  (Supabase) No valid rows to push after validation.")
        return

    client = _get_client()
    with_url = [r for r in rows if r.get("url")]
    without_url = [r for r in rows if not r.get("url")]

    if with_url:
        client.table("posts").upsert(with_url, on_conflict="url").execute()
    if without_url:
        client.table("posts").insert(without_url).execute()

    print(f"  ☁️  Supabase: stored {len(rows)} post(s) (upsert where url present, else insert).")
