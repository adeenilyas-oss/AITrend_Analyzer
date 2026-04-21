"""
YouTube AI Short Content Scraper
Fetches transcripts from short AI news/update channels (videos under 10 minutes)

SETUP:
    pip install google-api-python-client youtube-transcript-api python-dotenv

.env file:
    YOUTUBE_API_KEY=your_key_here
"""

import os
import re
import json
import time
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Optional
from pathlib import Path

from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import (
    TranscriptsDisabled,
    NoTranscriptFound,
    VideoUnavailable,
)
from dotenv import load_dotenv

load_dotenv()

# ==================== CONFIGURATION ====================
AI_CHANNELS = [
    {"handle": "@TwoMinutePapers", "description": "AI research papers explained concisely"},
    {"handle": "@aiexplained-official", "description": "Concise breakdowns of AI models and news"},
    {"handle": "@TheAIGrid", "description": "Latest AI tools and breakthroughs"},
    {"handle": "@MattVidProAI", "description": "Quick AI tool demos and news"},
    {"handle": "@TheAIAdvantage", "description": "Practical AI productivity tips and news"},
    {"handle": "@WesRoth", "description": "AI releases, research and tech news"},
]

MAX_VIDEOS_PER_CHANNEL = 10
MAX_DURATION_SECONDS = 600   
DAYS_BACK = 7
OUTPUT_FILE = "youtube_transcripts.json"
# =======================================================


class YouTubeTranscriptScraper:
    def __init__(self):
        self.api_key = (os.getenv("YOUTUBE_API_KEY") or "").strip()
        if not self.api_key:
            raise ValueError("YOUTUBE_API_KEY not found in .env file")
        self.youtube = build("youtube", "v3", developerKey=self.api_key)
        self._ytt = YouTubeTranscriptApi()
        self.results: List[Dict] = []

    def resolve_handle(self, handle: str) -> Optional[str]:
        clean = handle.lstrip("@")
        try:
            resp = self.youtube.channels().list(part="id", forHandle=clean).execute()
            items = resp.get("items", [])
            if not items:
                print(f"  ⚠️  Could not resolve handle: {handle}")
                return None
            return items[0]["id"]
        except HttpError as e:
            print(f"  ❌ API error resolving handle {handle}: {e}")
            return None

    def _get_uploads_playlist_id(self, channel_id: str) -> Optional[str]:
        try:
            resp = self.youtube.channels().list(part="contentDetails", id=channel_id).execute()
            items = resp.get("items", [])
            if not items:
                return None
            return items[0]["contentDetails"]["relatedPlaylists"]["uploads"]
        except HttpError as e:
            print(f"  ❌ API error fetching uploads playlist: {e}")
            return None

    def _get_recent_video_ids(self, uploads_id: str, cutoff: datetime) -> List[str]:
        video_ids: List[str] = []
        next_page_token: Optional[str] = None

        while len(video_ids) < MAX_VIDEOS_PER_CHANNEL * 3:
            try:
                resp = self.youtube.playlistItems().list(
                    part="snippet,contentDetails",
                    playlistId=uploads_id,
                    maxResults=50,
                    pageToken=next_page_token,
                ).execute()
            except HttpError as e:
                print(f"  ❌ Playlist fetch error: {e}")
                break

            for item in resp.get("items", []):
                pub_str = item["snippet"]["publishedAt"]
                pub_dt = datetime.fromisoformat(pub_str.replace("Z", "+00:00"))
                if pub_dt < cutoff:
                    return video_ids
                video_ids.append(item["contentDetails"]["videoId"])

            next_page_token = resp.get("nextPageToken")
            if not next_page_token:
                break

        return video_ids

    def get_channel_videos(self, channel_id: str) -> List[Dict]:
        cutoff = datetime.now(tz=timezone.utc) - timedelta(days=DAYS_BACK)
        uploads_id = self._get_uploads_playlist_id(channel_id)
        if not uploads_id:
            return []

        video_ids = self._get_recent_video_ids(uploads_id, cutoff)
        if not video_ids:
            return []

        videos: List[Dict] = []

        for batch_start in range(0, len(video_ids), 50):
            batch = video_ids[batch_start: batch_start + 50]
            try:
                details = self.youtube.videos().list(
                    part="snippet,contentDetails,statistics", id=",".join(batch)
                ).execute()
            except HttpError as e:
                print(f"  ❌ Video details error: {e}")
                continue

            for item in details.get("items", []):
                dur_secs = self._parse_duration(item["contentDetails"]["duration"])
                if dur_secs > MAX_DURATION_SECONDS:
                    continue

                videos.append({
                    "video_id": item["id"],
                    "title": item["snippet"]["title"],
                    "published_at": item["snippet"]["publishedAt"],
                    "description": item["snippet"]["description"][:500],
                    "duration_seconds": dur_secs,
                    "duration_minutes": round(dur_secs / 60, 1),
                    "views": int(item["statistics"].get("viewCount", 0)),
                    "likes": int(item["statistics"].get("likeCount", 0)),
                    "url": f"https://youtube.com/watch?v={item['id']}",
                })

                if len(videos) >= MAX_VIDEOS_PER_CHANNEL:
                    return videos

        return videos

    @staticmethod
    def _parse_duration(iso: str) -> int:
        m = re.fullmatch(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso)
        if not m:
            return 0
        return int(m.group(1) or 0) * 3600 + int(m.group(2) or 0) * 60 + int(m.group(3) or 0)

    def get_transcript(self, video_id: str) -> Optional[str]:
        try:
            fetched = self._ytt.fetch(video_id, languages=["en", "en-US", "en-GB"])
            return self._clean_transcript(fetched)
        except (TranscriptsDisabled, NoTranscriptFound, VideoUnavailable):
            pass
        except Exception:
            pass

        try:
            transcript_list = self._ytt.list(video_id)
            for t in transcript_list:
                try:
                    fetched = t.fetch()
                    return self._clean_transcript(fetched)
                except Exception:
                    continue
        except (TranscriptsDisabled, NoTranscriptFound, VideoUnavailable):
            return None
        except Exception as e:
            print(f"    ⚠️  Transcript error: {e}")
            return None

        return None

    @staticmethod
    def _clean_transcript(fetched) -> str:
        parts: List[str] = []
        for snippet in fetched:
            if isinstance(snippet, dict):
                parts.append(snippet.get("text", ""))
            else:
                parts.append(getattr(snippet, "text", str(snippet)))

        text = " ".join(parts)
        text = re.sub(r"\n+", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    def scrape_channel(self, channel: Dict) -> List[Dict]:
        handle = channel["handle"]
        print(f"\n📺  {handle}  --  {channel['description']}")

        channel_id = self.resolve_handle(handle)
        if not channel_id:
            return []

        print(f"   🔑 Resolved ID: {channel_id}")

        videos = self.get_channel_videos(channel_id)
        print(f"   🎬 {len(videos)} short video(s) from last {DAYS_BACK} days")

        results: List[Dict] = []

        for idx, video in enumerate(videos, 1):
            print(f"\n   [{idx}/{len(videos)}] {video['title'][:65]}")
            print(f"           ⏱️  {video['duration_minutes']} min | 👁️  {video['views']:,} views")

            transcript = self.get_transcript(video["video_id"])

            if transcript:
                print(f"           ✅ Transcript: {len(transcript):,} chars")
                # Normalize to standard format immediately
                results.append({
                    "platform": "youtube",
                    "source": handle,
                    "content": transcript,
                    "posted_at": video["published_at"],
                    "url": video["url"]
                })
            else:
                print("           ❌ No transcript available")

            time.sleep(1)

        # Deduplicate results for this channel
        seen = set()
        unique_results = []
        for item in results:
            key = (item["url"], item["source"])  # URL is unique for YouTube
            if key not in seen:
                seen.add(key)
                unique_results.append(item)

        print(f"\n   📊 Collected {len(unique_results)} unique transcript(s)")
        return unique_results

    def save_results(self):
        if not self.results:
            print("\n⚠️  Nothing to save.")
            return

        try:
            from posts_to_supabase import push_posts

            push_posts(self.results)
        except Exception as e:
            print(f"\n❌ Supabase push failed: {e}")

        if os.getenv("SCRAPER_SAVE_JSON", "").strip() in ("1", "true", "yes"):
            with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
                json.dump(self.results, f, indent=2, ensure_ascii=False)
            print(f"\n💾 Saved {len(self.results)} transcript(s) → {OUTPUT_FILE}")

    def print_summary(self):
        if not self.results:
            return

        print("\n" + "=" * 60)
        print("📊  SUMMARY")
        print("=" * 60)

        counts: Dict[str, int] = {}
        total_chars = 0
        for r in self.results:
            counts[r["source"]] = counts.get(r["source"], 0) + 1
            total_chars += len(r["content"])

        for ch, n in counts.items():
            print(f"   {ch:<38} {n} transcript(s)")

        print(f"\n   Total transcripts : {len(self.results)}")
        print(f"   Total characters  : {total_chars:,}")
        print(f"   Output file       : {OUTPUT_FILE}")
        print("=" * 60)

    def run(self):
        print("\n" + "=" * 60)
        print("🎯  YouTube AI Short Content Scraper")
        print(f"    Last {DAYS_BACK} days | Max duration: {MAX_DURATION_SECONDS // 60} min")
        print("=" * 60)

        for i, channel in enumerate(AI_CHANNELS):
            try:
                channel_results = self.scrape_channel(channel)
                self.results.extend(channel_results)
                # Save incrementally
                self.save_results()
            except Exception as e:
                print(f"\n❌ Unexpected error on {channel['handle']}: {e}")

            if i < len(AI_CHANNELS) - 1:
                print("\n⏳ Cooling down 3 s ...")
                time.sleep(3)

        self.save_results()
        self.print_summary()


def main():
    scraper = None
    try:
        scraper = YouTubeTranscriptScraper()
        scraper.run()
    except ValueError as e:
        print(f"\n❌ Configuration error: {e}")
    except KeyboardInterrupt:
        print("\n\n⚠️  Interrupted.")
        if scraper and scraper.results:
            print("💾 Saving partial results ...")
            scraper.save_results()
    except Exception as e:
        print(f"\n❌ Critical error: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()