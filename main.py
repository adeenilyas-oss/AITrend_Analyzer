"""
================================================================================
ONE ENTRY POINT: python main.py
================================================================================

WHAT THIS RUNS (in order)
--------------------------
1) linkedin_post_extractor.py  → writes rows into Supabase table `posts`
2) twitter_post_extractor.py   → same
3) youtube_scrape.py           → same
4) trend_engine.py (optional)  → fills table `trends` for the DASHBOARD "trend cards" only

WHY trend_engine.py EXISTS (separate file = just organization)
----------------------------
- The **Ask / chatbot** page does NOT read `trends`. It uses RAG: vector search on `posts`,
  then OpenAI. So "what are the latest trends?" in chat = answered from **posts**, live.
- `trend_engine.py` is only for the **Dashboard** widget that shows a few pre-summarized
  cards (title + summary + score). If you do not care about those cards, set in .env:
      SKIP_TREND_ENGINE=1
  and you can ignore that file mentally.

SUPABASE SQL (run once in Supabase → SQL Editor, in this order)
---------------------------------------------------------------
1) Your long script: tables posts/profiles/trends + pgvector + match_posts / match_posts_recent
2) Your second script: profiles + user_id + RLS on posts/trends

ROOT .env (same folder as this file; NO spaces around "=")
-----------------------------------------------------------
  NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
  SUPABASE_SERVICE_ROLE_KEY=....     # required for Python to INSERT into posts under RLS
  LINKEDIN_EMAIL=...
  LINKEDIN_PASSWORD=...
  YOUTUBE_API_KEY=...
  OPENAI_API_KEY=...                 # only needed if you run trend_engine (step 4)

Optional:
  SCRAPER_SAVE_JSON=1                # also write linkedin_posts.json etc.
  SKIP_TREND_ENGINE=1                # skip step 4 entirely

FRONTEND (separate terminal)
---------------------------
  cd trend-platform
  npm install          # first time only
  npm run dev

  trend-platform/.env.local needs NEXT_PUBLIC_SUPABASE_* + OPENAI_API_KEY + EMBEDDING_SERVICE_URL

EMBEDDING API for /Ask (separate terminal, from project root)
------------------------------------------------------------
  .\\venv\\Scripts\\uvicorn.exe embedding_api:app --host 127.0.0.1 --port 8765
================================================================================
"""

import os
import subprocess
import sys

SCRAPERS = [
    "linkedin_post_extractor.py",
    "twitter_post_extractor.py",
    "youtube_scrape.py",
]


def main() -> int:
    root = os.path.dirname(os.path.abspath(__file__))
    if not os.path.exists(os.path.join(root, ".env")):
        print("ERROR: .env not found in project root.")
        return 1

    os.chdir(root)

    print(
        "\n>>> STEP 1–3: Scrapers → Supabase `posts` (embeddings added in posts_to_supabase.py)\n"
    )
    for name in SCRAPERS:
        path = os.path.join(root, name)
        if not os.path.exists(path):
            print(f"ERROR: missing script {name}")
            return 1
        print("\n" + "=" * 70)
        print(f"Running: {name}")
        print("=" * 70 + "\n")
        r = subprocess.run([sys.executable, name], cwd=root, check=False)
        if r.returncode != 0:
            print(f"\n⚠️  {name} exited with code {r.returncode} (continuing with next step).")

    skip_trends = os.getenv("SKIP_TREND_ENGINE", "").strip().lower() in ("1", "true", "yes")
    if skip_trends:
        print("\n>>> STEP 4 skipped (SKIP_TREND_ENGINE=1). Dashboard trend cards may be empty.\n")
    else:
        print(
            "\n>>> STEP 4: trend_engine.py → Supabase `trends` (dashboard cards only; not used by Ask)\n"
        )
        print("=" * 70)
        print("Running: trend_engine.py")
        print("=" * 70 + "\n")
        subprocess.run([sys.executable, "trend_engine.py"], cwd=root, check=False)

    print("\n" + "=" * 70)
    print("PIPELINE FINISHED")
    print("=" * 70)
    print("Next:")
    print("  • Check Supabase Table Editor: `posts`, then `trends` (if step 4 ran).")
    print("  • Frontend:  cd trend-platform  &&  npm run dev")
    print("  • Ask page:  start embedding_api on port 8765 (see docstring above).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
