"""
🚀 UNIFIED AI CONTENT SCRAPER + EMBEDDINGS + SUPABASE INGESTION
One script that does it all:
1. Scrapes LinkedIn, Twitter, YouTube
2. Generates 384-dim embeddings
3. Stores directly in Supabase
"""

import os
import time
import asyncio
import re
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Optional
from dotenv import load_dotenv

# Data fetching
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout
from googleapiclient.discovery import build
from youtube_transcript_api import YouTubeTranscriptApi

# AI/ML
from sentence_transformers import SentenceTransformer

# Database
from supabase import create_client

load_dotenv()

# Initialize services
MODEL = SentenceTransformer('all-MiniLM-L6-v2')  # 384-dim embeddings


def _env_strip(*keys: str) -> Optional[str]:
    for key in keys:
        raw = os.getenv(key)
        if raw is None:
            continue
        value = str(raw).strip()
        if value:
            return value
    return None


def _create_supabase_admin():
    """
    Scrapers should use the service role key so inserts bypass RLS.
    Falls back to SUPABASE_KEY / publishable key for local-only dev (may fail if RLS is enabled).
    """
    url = _env_strip("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_URL")
    key = _env_strip(
        "SUPABASE_SERVICE_ROLE_KEY",
        "SUPABASE_KEY",
        "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    )
    if not url or not key:
        raise RuntimeError(
            "Missing Supabase credentials. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY "
            "(recommended) in your .env at the project root."
        )
    return create_client(url, key)

# Configuration
AI_PROFILES_LINKEDIN = [
    "alliekmiller",              # Allie K. Miller (very active, AI + business)
    "ethanmollick",               # Ethan Mollick (high-quality + frequent)
    "pascalbornet",                # Pascal Bornet (AI automation, daily posts)
    "bernardmarr",                 # Bernard Marr (AI trends, very consistent)
    "stevenouri",                 # Steve Nouri (extremely active AI content)
    "linasbeliunas",               # Linas Beliūnas (AI tools + trends, frequent)
    "rowancheung",                 # Rowan Cheung (AI news + daily updates)
    "aishwaryasrinivasan",         # Aishwarya Srinivasan (AI/ML content)
]

AI_PROFILES_TWITTER = ["AndrewYNg", "karpathy", "OpenAI", "ylecun", "demishassabis"]

AI_CHANNELS_YOUTUBE = [
    {"handle": "@TwoMinutePapers", "description": "AI research papers explained"},
    {"handle": "@aiexplained-official", "description": "AI models and news"},
    {"handle": "@TheAIGrid", "description": "AI tools and breakthroughs"},
    {"handle": "@MattVidProAI", "description": "AI tool demos"},
    {"handle": "@TheAIAdvantage", "description": "AI productivity tips"},
    {"handle": "@WesRoth", "description": "AI releases and news"},
]


class UnifiedScraper:
    """Scrapes all platforms and directly stores in Supabase"""
    
    def __init__(self):
        self.all_posts = []
        self.supabase = _create_supabase_admin()
        self.linkedin_ids, self.twitter_handles, self.youtube_channels = self._load_targets_from_profiles()
        yt_key = os.getenv("YOUTUBE_API_KEY")
        if not yt_key:
            raise RuntimeError("Missing YOUTUBE_API_KEY in .env")
        self.youtube = build("youtube", "v3", developerKey=yt_key)

    def _load_targets_from_profiles(self):
        """
        If `profiles` has rows, use the union of all users' handles (service role sees every row).
        If empty, fall back to built-in defaults.
        """
        linkedin_default = list(AI_PROFILES_LINKEDIN)
        twitter_default = list(AI_PROFILES_TWITTER)
        youtube_default = list(AI_CHANNELS_YOUTUBE)

        try:
            res = self.supabase.table("profiles").select("platform, handle").limit(2000).execute()
            rows = res.data or []
        except Exception as exc:
            print(f"⚠️  Could not read `profiles` from Supabase ({exc}). Using defaults.")
            rows = []

        if not rows:
            print("ℹ️  `profiles` is empty — using built-in default scrape lists.")
            return linkedin_default, twitter_default, youtube_default

        linkedin_ids: List[str] = []
        twitter_handles: List[str] = []
        youtube_channels: List[Dict[str, str]] = []

        for row in rows:
            platform = (row.get("platform") or "").lower().strip()
            handle = (row.get("handle") or "").strip().lstrip("@")
            if not handle:
                continue
            if platform == "linkedin":
                linkedin_ids.append(handle)
            elif platform == "twitter":
                twitter_handles.append(handle)
            elif platform == "youtube":
                h = handle if handle.startswith("@") else f"@{handle}"
                youtube_channels.append({"handle": h, "description": "user-tracked"})

        def dedupe_str(items: List[str]) -> List[str]:
            seen = set()
            out: List[str] = []
            for item in items:
                k = item.lower()
                if k in seen:
                    continue
                seen.add(k)
                out.append(item)
            return out

        def dedupe_yt(items: List[Dict[str, str]]) -> List[Dict[str, str]]:
            seen = set()
            out: List[Dict[str, str]] = []
            for ch in items:
                k = (ch.get("handle") or "").lower()
                if k in seen:
                    continue
                seen.add(k)
                out.append(ch)
            return out

        li = dedupe_str(linkedin_ids) if linkedin_ids else linkedin_default
        tw = dedupe_str(twitter_handles) if twitter_handles else twitter_default
        yt = dedupe_yt(youtube_channels) if youtube_channels else youtube_default

        print(
            f"ℹ️  Scrape targets from Supabase profiles — "
            f"LinkedIn:{len(li)} Twitter:{len(tw)} YouTube:{len(yt)}"
        )
        return li, tw, yt
    
    def generate_embedding(self, text: str) -> List[float]:
        """Generate 384-dim embedding"""
        if not text or not isinstance(text, str):
            return [0.0] * 384
        text = text[:512]  # Truncate
        embedding = MODEL.encode(text, convert_to_numpy=True)
        return embedding.tolist()
    
    def save_to_supabase(self, posts: List[Dict]):
        """Upsert posts with embeddings (URL is unique). Rows without URL are inserted."""
        if not posts:
            print("⚠️  No posts to save")
            return

        for post in posts:
            if "embedding" not in post:
                post["embedding"] = self.generate_embedding(post["content"])

        with_url = [p for p in posts if p.get("url")]
        without_url = [p for p in posts if not p.get("url")]

        try:
            if with_url:
                self.supabase.table("posts").upsert(with_url, on_conflict="url").execute()
            if without_url:
                self.supabase.table("posts").insert(without_url).execute()
            print(f"✅ Saved {len(posts)} posts to Supabase (upsert+insert)")
        except Exception as e:
            print(f"❌ Supabase error: {e}")
    
    # ==================== LINKEDIN ====================
    def scrape_linkedin(self):
        """Scrape LinkedIn posts"""
        print("\n" + "="*70)
        print("📱 SCRAPING LINKEDIN")
        print("="*70)
        
        email = os.getenv('LINKEDIN_EMAIL')
        password = os.getenv('LINKEDIN_PASSWORD')
        
        if not email or not password:
            print("❌ Missing LinkedIn credentials")
            return
        
        linkedin_posts = []
        pw = sync_playwright().start()
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1920, "height": 1080})
        page = context.new_page()
        
        try:
            # Login
            print("🔑 Logging into LinkedIn...")
            page.goto("https://www.linkedin.com/login")
            page.fill('input[name="session_key"]', email)
            page.fill('input[name="session_password"]', password)
            page.click('button[type="submit"]')
            
            try:
                page.wait_for_selector('text=Welcome back', timeout=30000)
                print("✅ Login successful!")
            except PlaywrightTimeout:
                print("⚠️  2FA/CAPTCHA required - solve manually")
                input("Press Enter after login...")
            
            # Scrape profiles
            cutoff = datetime.now() - timedelta(days=7)
            
            for profile_id in self.linkedin_ids:
                print(f"\n  → Scraping {profile_id}")
                url = f"https://www.linkedin.com/in/{profile_id}/recent-activity/all/"
                page.goto(url, wait_until="domcontentloaded", timeout=60000)
                
                # Scroll to load posts
                for _ in range(8):
                    page.evaluate("window.scrollBy(0, 1500)")
                    time.sleep(1.5)
                
                html = page.content()
                soup = BeautifulSoup(html, "html.parser")
                post_cards = soup.find_all("div", {"data-test-id": "activity-item"})
                
                print(f"  ℹ️  Found {len(post_cards)} post elements")
                
                for i, card in enumerate(post_cards):
                    try:
                        # Extract time
                        time_elem = card.find(string=re.compile(r'\d+[hdwmo]', re.I))
                        if not time_elem:
                            continue
                        
                        # Parse relative time
                        match = re.search(r'(\d+)\s*([hdwmo]+)', str(time_elem).lower())
                        if not match:
                            continue
                        
                        value, unit = match.groups()
                        value = int(value)
                        now = datetime.now()
                        
                        if 'h' in unit:
                            post_date = now - timedelta(hours=value)
                        elif 'd' in unit:
                            post_date = now - timedelta(days=value)
                        elif 'w' in unit:
                            post_date = now - timedelta(weeks=value)
                        elif 'mo' in unit:
                            post_date = now - timedelta(days=value * 30)
                        else:
                            continue
                        
                        if post_date < cutoff:
                            continue
                        
                        # Extract content
                        content_elem = card.find("div", class_=lambda x: x and "update-components-text" in x)
                        content = content_elem.get_text(strip=True) if content_elem else "No text"
                        
                        # Extract URL
                        activity_link = card.find("a", href=re.compile(r"activity|urn:li:activity"))
                        content_id = activity_link["href"].split("activity:")[-1].split("?")[0] if activity_link else f"post_{i}"
                        
                        linkedin_posts.append({
                            "platform": "linkedin",
                            "source": profile_id,
                            "content": content[:2000],
                            "posted_at": post_date.isoformat(),
                            "url": f"https://www.linkedin.com/feed/update/urn:li:activity:{content_id}",
                        })
                    except Exception as e:
                        continue
        
        finally:
            browser.close()
            pw.stop()
        
        print(f"\n✅ LinkedIn: {len(linkedin_posts)} posts")
        self.all_posts.extend(linkedin_posts)
        self.save_to_supabase(linkedin_posts)
    
    # ==================== TWITTER ====================
    def scrape_twitter(self):
        """Scrape Twitter/X posts"""
        print("\n" + "="*70)
        print("🐦 SCRAPING TWITTER/X")
        print("="*70)
        
        twitter_posts = []
        cutoff_date = datetime.now(tz=timezone.utc) - timedelta(days=7)
        
        async def scrape_profile(page, profile: str):
            posts = []
            try:
                await page.goto(
                    f"https://twitter.com/{profile}",
                    wait_until="domcontentloaded",
                    timeout=30000,
                )
                
                await asyncio.sleep(2)
                
                try:
                    await page.wait_for_selector(
                        'article[data-testid="tweet"]', timeout=30000
                    )
                except:
                    print(f"  ⚠️  No tweets found for @{profile}")
                    return posts
                
                # Scroll to load tweets
                for _ in range(8):
                    await page.evaluate("window.scrollBy(0, window.innerHeight * 2)")
                    await asyncio.sleep(2)
                
                tweets = await page.query_selector_all('article[data-testid="tweet"]')
                print(f"  ℹ️  Found {len(tweets)} tweet elements")
                
                for tweet in tweets[:50]:
                    try:
                        text_elem = await tweet.query_selector('div[data-testid="tweetText"]')
                        text = await text_elem.inner_text() if text_elem else ""
                        
                        time_elem = await tweet.query_selector("time")
                        tweet_date = None
                        tweet_url = None
                        
                        if time_elem:
                            datetime_str = await time_elem.get_attribute("datetime")
                            if datetime_str:
                                tweet_date = datetime.fromisoformat(
                                    datetime_str.replace("Z", "+00:00")
                                )
                        
                        link_elem = await tweet.query_selector("a[href*='/status/']")
                        if link_elem:
                            tweet_url = await link_elem.get_attribute("href")
                        
                        if tweet_date and tweet_date >= cutoff_date:
                            posts.append({
                                "platform": "twitter",
                                "source": profile,
                                "content": text.replace("\n", " ").strip(),
                                "posted_at": tweet_date.isoformat(),
                                "url": f"https://twitter.com{tweet_url}" if tweet_url else f"https://twitter.com/{profile}",
                            })
                    except:
                        continue
                
            except Exception as e:
                print(f"  ❌ Error scraping @{profile}: {e}")
            
            return posts
        
        # Run async scraping
        async def run_twitter():
            from playwright.async_api import async_playwright
            
            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                page = await browser.new_page()
                
                all_tweets = []
                for profile in self.twitter_handles:
                    print(f"\n  → Scraping @{profile}")
                    tweets = await scrape_profile(page, profile)
                    all_tweets.extend(tweets)
                    await asyncio.sleep(5)
                
                await browser.close()
                return all_tweets
        
        twitter_posts = asyncio.run(run_twitter())
        print(f"\n✅ Twitter: {len(twitter_posts)} posts")
        self.all_posts.extend(twitter_posts)
        self.save_to_supabase(twitter_posts)
    
    # ==================== YOUTUBE ====================
    def scrape_youtube(self):
        """Scrape YouTube transcripts"""
        print("\n" + "="*70)
        print("📺 SCRAPING YOUTUBE")
        print("="*70)
        
        youtube_posts = []
        cutoff = datetime.now(tz=timezone.utc) - timedelta(days=7)
        
        def resolve_handle(handle: str) -> Optional[str]:
            try:
                handle = handle.lstrip("@")
                resp = self.youtube.channels().list(part="id", forHandle=handle).execute()
                items = resp.get("items", [])
                return items[0]["id"] if items else None
            except:
                return None
        
        def get_transcript(video_id: str) -> Optional[str]:
            try:
                fetched = YouTubeTranscriptApi.fetch_transcript(video_id, languages=['en'])
                text = " ".join([item['text'] for item in fetched])
                text = re.sub(r"\s+", " ", text).strip()
                return text
            except:
                return None
        
        def parse_duration(iso: str) -> int:
            m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso)
            if not m:
                return 0
            return int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + int(m.group(3) or 0)
        
        for channel in self.youtube_channels:
            handle = channel["handle"]
            print(f"\n  → {handle}")
            
            channel_id = resolve_handle(handle)
            if not channel_id:
                print(f"  ⚠️  Could not resolve {handle}")
                continue
            
            try:
                # Get uploads playlist
                resp = self.youtube.channels().list(part="contentDetails", id=channel_id).execute()
                uploads_id = resp["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
                
                # Get recent videos
                video_ids = []
                next_page_token = None
                
                while len(video_ids) < 10:
                    resp = self.youtube.playlistItems().list(
                        part="snippet,contentDetails",
                        playlistId=uploads_id,
                        maxResults=50,
                        pageToken=next_page_token,
                    ).execute()
                    
                    for item in resp.get("items", []):
                        pub_str = item["snippet"]["publishedAt"]
                        pub_dt = datetime.fromisoformat(pub_str.replace("Z", "+00:00"))
                        if pub_dt < cutoff:
                            break
                        video_ids.append(item["contentDetails"]["videoId"])
                    
                    next_page_token = resp.get("nextPageToken")
                    if not next_page_token or len(video_ids) >= 10:
                        break
                
                # Get video details and transcripts
                for video_id in video_ids[:10]:
                    try:
                        details = self.youtube.videos().list(
                            part="snippet,contentDetails",
                            id=video_id
                        ).execute()
                        
                        item = details["items"][0]
                        dur_secs = parse_duration(item["contentDetails"]["duration"])
                        
                        if dur_secs > 600:  # Skip videos > 10 min
                            continue
                        
                        transcript = get_transcript(video_id)
                        if transcript:
                            youtube_posts.append({
                                "platform": "youtube",
                                "source": handle,
                                "content": transcript,
                                "posted_at": item["snippet"]["publishedAt"],
                                "url": f"https://youtube.com/watch?v={video_id}",
                            })
                    except:
                        continue
            
            except Exception as e:
                print(f"  ❌ Error: {e}")
        
        print(f"\n✅ YouTube: {len(youtube_posts)} transcripts")
        self.all_posts.extend(youtube_posts)
        self.save_to_supabase(youtube_posts)
    
    def run(self):
        """Run all scrapers"""
        print("UNIFIED AI CONTENT SCRAPER - STARTS NOW")
        
        print(f"⏰ Starting at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"📍 Supabase URL: {_env_strip('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_URL')}\n")
        
        # Scrape all platforms
        self.scrape_linkedin()
        self.scrape_twitter()
        self.scrape_youtube()
        
        # Summary
        print("\n" + "="*70)
        print("📊 FINAL SUMMARY")
        print("="*70)
        print(f"Total posts scraped: {len(self.all_posts)}")
        print(f"✅ All posts stored directly in Supabase!")
        print(f"⏰ Completed at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")


if __name__ == "__main__":
    scraper = UnifiedScraper()
    scraper.run()
