import os
import re
import json
import time
from datetime import datetime, timedelta
from dotenv import load_dotenv
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

load_dotenv()

# Expanded list of active AI/tech profiles
AI_PROFILES = [
    "andrewyng",
    "aravind-srinivas-16051987",
    "andrej-karpathy",
    "lexfridman",
    "yann-lecun",
    "demishassabis",
]

OUTPUT_FILE = "linkedin_posts.json"


class LinkedInPostScraper:
    def __init__(self, email: str, password: str, headless: bool = False):
        self.email = email
        self.password = password
        self.headless = headless
        self.browser = None
        self.context = None
        self.page = None

    def _parse_relative_time(self, time_str: str) -> datetime | None:
        try:
            match = re.search(r'(\d+)\s*([hdwmo]+)', time_str.lower())
            if not match:
                return None
            value, unit = match.groups()
            value = int(value)
            now = datetime.now()
            if 'h' in unit:
                return now - timedelta(hours=value)
            if 'd' in unit:
                return now - timedelta(days=value)
            if 'w' in unit:
                return now - timedelta(weeks=value)
            if 'mo' in unit:
                return now - timedelta(days=value * 30)
            return None
        except:
            return None

    def start(self):
        print("Launching browser...")
        pw = sync_playwright().start()
        self.browser = pw.chromium.launch(headless=self.headless, slow_mo=800)
        self.context = self.browser.new_context(
            viewport={"width": 1920, "height": 1080},
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
        )
        self.page = self.context.new_page()
        self._login()

    def _login(self):
        print("🔑 Logging into LinkedIn...")
        self.page.goto("https://www.linkedin.com/login")
        self.page.fill('input[name="session_key"]', self.email)
        self.page.fill('input[name="session_password"]', self.password)
        self.page.click('button[type="submit"]')
        
        try:
            self.page.wait_for_selector('text=Welcome back', timeout=30000)
            print("✅ Login successful!")
        except PlaywrightTimeout:
            print("⚠️  Possible 2FA/CAPTCHA – solve it manually")
            input("Press Enter after you complete login/2FA...")

    def scrape_profile_posts(self, public_id: str, days: int = 7) -> list[dict]:
        cutoff = datetime.now() - timedelta(days=days)
        posts_data = []
        url = f"https://www.linkedin.com/in/{public_id}/recent-activity/all/"

        print(f"  → Visiting activity page: {url}")
        self.page.goto(url, wait_until="domcontentloaded", timeout=60000)

        # Scroll to load posts
        print("  → Scrolling to load recent posts...")
        for _ in range(8):
            self.page.evaluate("window.scrollBy(0, 1500)")
            time.sleep(1.5)

        html = self.page.content()
        soup = BeautifulSoup(html, "html.parser")

        # Find post containers
        post_cards = soup.find_all("div", {"data-test-id": "activity-item"}) or \
                     soup.find_all("div", class_=lambda x: x and "feed-shared-update-v2" in x)

        print(f"  → Found {len(post_cards)} post elements")

        for i, card in enumerate(post_cards):
            try:
                # Extract time
                time_elem = card.find(string=re.compile(r'\d+[hdwmo]', re.I))
                if not time_elem:
                    continue
                post_date = self._parse_relative_time(str(time_elem))
                if not post_date or post_date < cutoff:
                    continue

                # Extract content
                content_elem = card.find("div", class_=lambda x: x and ("update-components-text" in x or "feed-shared-text" in x))
                content = content_elem.get_text(strip=True) if content_elem else "No text content"

                # Extract URL/ID
                activity_link = card.find("a", href=re.compile(r"activity|urn:li:activity"))
                content_id = activity_link["href"].split("activity:")[-1].split("?")[0] if activity_link and "activity:" in activity_link.get("href", "") else f"post_{i}"

                # Normalize to standard format immediately
                posts_data.append({
                    "platform": "linkedin",
                    "source": public_id,
                    "content": content[:2000],
                    "posted_at": post_date.isoformat(),
                    "url": f"https://www.linkedin.com/feed/update/urn:li:activity:{content_id}"
                })

            except Exception:
                continue

        # Deduplicate posts
        seen = set()
        unique_posts = []
        for item in posts_data:
            key = (item["url"], item["source"])  # URL is unique for LinkedIn
            if key not in seen:
                seen.add(key)
                unique_posts.append(item)

        print(f"  → Extracted {len(unique_posts)} unique posts within last {days} days")
        return unique_posts

    def close(self):
        if self.browser:
            self.browser.close()
        print("🛑 Browser closed.")


def save_results(all_posts: list[dict]):
    """Save normalized and deduplicated results"""
    if not all_posts:
        print("No posts to save")
        return

    # Final global deduplication (in case of duplicates across profiles)
    seen = set()
    unique_posts = []
    for item in all_posts:
        key = (item["url"], item["source"])
        if key not in seen:
            seen.add(key)
            unique_posts.append(item)

    try:
        from posts_to_supabase import push_posts

        push_posts(unique_posts)
    except Exception as e:
        print(f"\n❌ Supabase push failed: {e}")

    if os.getenv("SCRAPER_SAVE_JSON", "").strip() in ("1", "true", "yes"):
        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
            json.dump(unique_posts, f, indent=2, ensure_ascii=False)
        print(f"\n💾 Saved {len(unique_posts)} unique posts → {OUTPUT_FILE}")


def main():
    email = os.getenv("LINKEDIN_EMAIL")
    password = os.getenv("LINKEDIN_PASSWORD")
    if not email or not password:
        print("❌ Please set LINKEDIN_EMAIL and LINKEDIN_PASSWORD in .env")
        return

    scraper = LinkedInPostScraper(email, password, headless=True)
    all_posts = []

    try:
        scraper.start()
        print("\nStarting scrape of recent posts (last 7 days)...\n")

        for pid in AI_PROFILES:
            print("=" * 70)
            print(f"Scraping: {pid} → https://www.linkedin.com/in/{pid}")
            print("=" * 70)
            posts = scraper.scrape_profile_posts(pid)
            all_posts.extend(posts)
            
            # Save after each profile (incremental save)
            save_results(all_posts)
            
            # Preview
            for p in posts[:2]:
                print(f"   ✅ {p['posted_at'][:10]} | {p['content'][:100]}...")

        print(f"\n✅ DONE! Total unique posts collected: {len(all_posts)}")
        save_results(all_posts)

    finally:
        scraper.close()


if __name__ == "__main__":
    main()