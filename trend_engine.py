"""
Trend Detection Engine
Runs periodically to detect emerging AI trends from recent posts
"""

import os
import json
from datetime import datetime, timedelta
from typing import List, Dict
from openai import OpenAI
from supabase import create_client
from dotenv import load_dotenv

load_dotenv()


def _env_strip(*keys: str):
    for key in keys:
        raw = os.getenv(key)
        if raw is None:
            continue
        value = str(raw).strip()
        if value:
            return value
    return None


# Initialize clients
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

_supabase = None


def get_supabase():
    global _supabase
    if _supabase is not None:
        return _supabase
    url = _env_strip("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL")
    key = _env_strip(
        "SUPABASE_SERVICE_ROLE_KEY",
        "SUPABASE_KEY",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    )
    if not url or not key:
        raise RuntimeError(
            "Missing Supabase URL/key for trend_engine (set SUPABASE_SERVICE_ROLE_KEY if RLS is enabled)."
        )
    _supabase = create_client(url, key)
    return _supabase


def fetch_recent_posts(days_back: int = 7) -> List[Dict]:
    """Fetch posts from the last N days"""
    cutoff = datetime.now() - timedelta(days=days_back)
    
    try:
        response = (
            get_supabase()
            .table('posts')
            .select('id, platform, source, content, posted_at, url')
            .gte('posted_at', cutoff.isoformat())
            .order('posted_at', desc=True)
            .limit(100)
            .execute()
        )
        
        return response.data or []
    except Exception as e:
        print(f"❌ Error fetching posts: {e}")
        return []


def detect_trends(posts: List[Dict]) -> List[Dict]:
    """Use OpenAI to detect trends from posts"""
    if not posts:
        return []
    
    # Prepare context
    posts_text = "\n\n".join(
        f"[{p['platform'].upper()} - @{p['source']}] {p['content'][:500]}"
        for p in posts[:50]  # Use top 50 posts
    )
    
    prompt = f"""Analyze these recent AI posts and identify the top 5 emerging trends.
For each trend, provide:
1. A catchy title (max 50 chars)
2. A brief summary (max 200 chars)
3. A score from 0-1 indicating trend strength

Return as valid JSON array with objects: {{"title": "", "summary": "", "score": 0.0}}

Posts:
{posts_text}"""
    
    try:
        response = openai_client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": "You are an AI trend analyst. Extract emerging trends from recent posts. Return only valid JSON.",
                },
                {"role": "user", "content": prompt},
            ],
            temperature=0.7,
            max_tokens=500,
        )
        
        # Extract JSON from response
        content = response.choices[0].message.content
        # Try to find JSON in the response
        start = content.find('[')
        end = content.rfind(']') + 1
        if start != -1 and end > start:
            json_str = content[start:end]
            trends = json.loads(json_str)
            return trends[:5]  # Return top 5
        return []
    except Exception as e:
        print(f"❌ Error detecting trends: {e}")
        return []


def store_trends(trends: List[Dict]) -> bool:
    """Store detected trends in Supabase"""
    if not trends:
        print("⚠️  No trends to store")
        return False
    
    try:
        # Prepare data for insertion
        trend_data = [
            {
                "title": t.get("title", ""),
                "summary": t.get("summary", ""),
                "score": float(t.get("score", 0)),
            }
            for t in trends
        ]
        
        response = get_supabase().table('trends').insert(trend_data).execute()
        
        print(f"✅ Stored {len(response.data)} trends")
        return True
    except Exception as e:
        print(f"❌ Error storing trends: {e}")
        return False


def run_trend_detection():
    """Main trend detection workflow"""
    print("\n" + "=" * 60)
    print("🔍 Running Trend Detection Engine")
    print("=" * 60)
    
    # Fetch recent posts
    print("\n📥 Fetching recent posts...")
    posts = fetch_recent_posts(days_back=7)
    print(f"✅ Fetched {len(posts)} posts")
    
    if not posts:
        print("⚠️  No posts to analyze")
        return
    
    # Detect trends
    print("\n🧠 Analyzing trends with AI...")
    trends = detect_trends(posts)
    
    if trends:
        print(f"✅ Detected {len(trends)} trends:")
        for i, trend in enumerate(trends, 1):
            print(f"   {i}. {trend.get('title')} (Score: {trend.get('score', 0):.2f})")
    else:
        print("⚠️  No trends detected")
        return
    
    # Store trends
    print("\n💾 Storing trends...")
    store_trends(trends)
    
    print("\n" + "=" * 60)
    print("✅ Trend detection complete!")
    print("=" * 60)


if __name__ == "__main__":
    run_trend_detection()
