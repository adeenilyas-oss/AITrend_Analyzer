import asyncio
import json
import os
from datetime import datetime, timedelta, timezone

PROFILES = ["AndrewYNg", "karpathy", "OpenAI", "ylecun", "demishassabis"]
MAX_TWEETS = 50
OUTPUT_JSON = "tweets_output.json"


async def scrape_profile(page, profile: str) -> list[dict]:
    print(f"\n📱 Scraping @{profile}...")
    profile_tweets = []

    cutoff_date = datetime.now(tz=timezone.utc) - timedelta(days=7)

    try:
        await page.goto(
            f"https://twitter.com/{profile}",
            wait_until="domcontentloaded",
            timeout=30000,
        )

        await asyncio.sleep(2)
        for label in ["Close", "close", "Not now", "Maybe later"]:
            try:
                btn = page.locator(f'[aria-label="{label}"]').first
                await btn.click(timeout=2000)
                await asyncio.sleep(1)
                break
            except Exception:
                pass

        try:
            await page.wait_for_selector(
                'article[data-testid="tweet"]', timeout=30000
            )
        except Exception:
            print(f"  ⚠️  Timed out waiting for tweets — login wall may be blocking @{profile}")
            return []

        for _ in range(8):
            await page.evaluate("window.scrollBy(0, window.innerHeight * 2)")
            await asyncio.sleep(2)

        tweets = await page.query_selector_all('article[data-testid="tweet"]')
        print(f"  ℹ️  Raw tweet elements found: {len(tweets)}")

        for tweet in tweets[:MAX_TWEETS]:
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

                # Extract tweet URL
                link_elem = await tweet.query_selector("a[href*='/status/']")
                if link_elem:
                    tweet_url = await link_elem.get_attribute("href")

                if tweet_date and tweet_date >= cutoff_date:
                    profile_tweets.append(
                        {
                            "profile": profile,
                            "content": text.replace("\n", " ").strip(),
                            "posted_at": tweet_date.isoformat(),
                            "url": f"https://twitter.com{tweet_url}" if tweet_url else f"https://twitter.com/{profile}/status",
                        }
                    )

            except Exception as e:
                print(f"    ⚠️  Skipped a tweet: {e}")
                continue

        print(f"  ✅ Found {len(profile_tweets)} tweet(s) from last 7 days")

    except Exception as e:
        print(f"  ❌ Error scraping @{profile}: {e}")

    return profile_tweets


def save_json(tweets: list[dict]):
    """Normalize and deduplicate before saving"""
    if not tweets:
        return

    # Step 1: Normalize to standard format
    normalized = []

    for tweet in tweets:
        normalized.append({
            "platform": "twitter",
            "source": tweet["profile"],
            "content": tweet["content"],
            "posted_at": tweet["posted_at"],
            "url": tweet.get("url", f"https://twitter.com/{tweet['profile']}")
        })

    # Step 2: Deduplicate
    seen = set()
    unique = []

    for item in normalized:
        # Use URL if available, otherwise content + source
        key = (item["url"], item["source"]) if item["url"] else (item["content"][:100], item["source"])
        if key not in seen:
            seen.add(key)
            unique.append(item)

    try:
        from posts_to_supabase import push_posts

        push_posts(unique)
    except Exception as e:
        print(f"\n❌ Supabase push failed: {e}")

    if os.getenv("SCRAPER_SAVE_JSON", "").strip() in ("1", "true", "yes"):
        with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
            json.dump(unique, f, indent=2, ensure_ascii=False)
        print(f"\n💾 Saved {len(unique)} unique tweets (normalized + deduplicated) to {OUTPUT_JSON}")


async def main():
    from playwright.async_api import async_playwright

    all_tweets = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=[
                "--disable-blink-features=AutomationControlled",
                "--disable-dev-shm-usage",
                "--no-sandbox",
                "--disable-setuid-sandbox",
            ],
        )
        context = await browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/122.0.0.0 Safari/537.36"
            ),
            viewport={"width": 1280, "height": 800},
            locale="en-US",
        )

        await context.add_init_script(
            "Object.defineProperty(navigator, 'webdriver', {get: () => undefined})"
        )

        page = await context.new_page()

        for profile in PROFILES:
            tweets = await scrape_profile(page, profile)
            all_tweets.extend(tweets)
            save_json(all_tweets)  # Save after each profile to preserve progress
            await asyncio.sleep(5)

        await browser.close()

    print(
        f"\n✅ Done! {len(all_tweets)} tweet(s) from last 7 days collected"
    )
    save_json(all_tweets)  # Final save with all data


if __name__ == "__main__":
    asyncio.run(main())