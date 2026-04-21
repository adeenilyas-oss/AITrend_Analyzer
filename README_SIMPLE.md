# 🚀 AI TREND PLATFORM - SIMPLIFIED FLOW

## ✅ What You Have

You now have **ONE unified Python script** that does EVERYTHING:

```
python run_scraper.py
↓
✅ Scrapes LinkedIn, Twitter, YouTube
✅ Generates 384-dim embeddings 
✅ Stores directly in Supabase
✅ NO JSON files, NO extra steps
```

---

## 🎯 HOW TO RUN (SUPER SIMPLE)

### Option 1: Run Everything at Once (Easiest)
```bash
python main.py
```

This does:
1. Scrapes all 3 platforms → generates embeddings → stores in Supabase
2. Detects trends
3. Starts Next.js dashboard on http://localhost:3000

**That's it!**

---

### Option 2: Run Individual Steps

**Just the scraper:**
```bash
python run_scraper.py
```

Output:
```
📱 SCRAPING LINKEDIN
  → Scraping andrewyng
  ℹ️  Found 15 post elements
✅ LinkedIn: 12 posts
✅ Saved 12 posts to Supabase

🐦 SCRAPING TWITTER/X
  → Scraping @AndrewYNg
  ℹ️  Found 8 tweet elements
✅ Twitter: 8 posts
✅ Saved 8 posts to Supabase

📺 SCRAPING YOUTUBE
  → @TwoMinutePapers
✅ YouTube: 5 transcripts
✅ Saved 5 transcripts to Supabase

📊 FINAL SUMMARY
Total posts scraped: 25
✅ All posts stored directly in Supabase!
```

**Then detect trends:**
```bash
python trend_engine.py
```

**Then start dashboard:**
```bash
cd trend-platform
npm run dev
```

Visit: http://localhost:3000

---

## 📊 What Happens Behind the Scenes

```
run_scraper.py does:
├─ Connect to Supabase
├─ Scrape LinkedIn
│  ├─ Login with credentials
│  ├─ Extract posts from profiles
│  ├─ Generate embeddings (384-dim)
│  └─ Upload to Supabase directly
├─ Scrape Twitter
│  ├─ Use Playwright to load tweets
│  ├─ Generate embeddings
│  └─ Upload to Supabase
├─ Scrape YouTube
│  ├─ Get video transcripts
│  ├─ Generate embeddings
│  └─ Upload to Supabase
└─ Done! All in Supabase, no JSON files

trend_engine.py does:
├─ Fetch last 7 days of posts
├─ Send to OpenAI: "Find top 5 trends"
└─ Store trends in Supabase trends table

Dashboard shows:
├─ Trends from trends table
├─ Recent posts from posts table
├─ Ask AI queries with RAG search
└─ Manage profiles
```

---

## ⚙️ Your .env (Already Set!)

```
LINKEDIN_EMAIL=adeenilyas0@gmail.com              ✅
LINKEDIN_PASSWORD=mylinkedinacc                   ✅
YOUTUBE_API_KEY=AIzaSyAv1Mae3R9J6Oxx...          ✅
SUPABASE_URL=https://nqyzbyxplybvgmwzxiqk...    ✅
SUPABASE_KEY=eyJhbGciOiJIUzI1NiIs...            ✅
OPENAI_API_KEY=sk-proj-z2_JVw1PPoWDe...         ✅
```

All credentials are there! Ready to go.

---

## 🎯 Dashboard URLs

After running, visit:

| Page | URL | What It Does |
|------|-----|------------|
| **Dashboard** | http://localhost:3000/dashboard | View trends & posts |
| **Ask AI** | http://localhost:3000/ask | Ask questions, get answers with sources |
| **Sources** | http://localhost:3000/sources | Add/manage profiles to track |

---

## 🐛 Troubleshooting

### "Module not found: supabase"
```bash
pip install supabase
```

### "ModuleNotFoundError: sentence_transformers"
```bash
pip install sentence-transformers
```

### "Supabase error: table posts does not exist"
Your Supabase needs the schema. Ask me to create it.

### "OpenAI API error"
Check your OPENAI_API_KEY is correct and has credits.

### "LinkedIn login fails"
2FA might be enabled. Script will ask you to solve it manually.

---

## 📋 What Gets Stored in Supabase

**posts table:**
```json
{
  "id": "uuid",
  "platform": "linkedin|twitter|youtube",
  "source": "@username",
  "content": "Post text...",
  "url": "https://linkedin.com/...",
  "posted_at": "2024-04-19T10:30:00Z",
  "embedding": [0.123, -0.456, ...],  // 384 dimensions
  "created_at": "2024-04-19T12:00:00Z"
}
```

**trends table:**
```json
{
  "id": "uuid",
  "title": "Multimodal AI Breakthrough",
  "summary": "New models combining vision and language...",
  "score": 0.87,
  "created_at": "2024-04-19T12:00:00Z"
}
```

**profiles table:**
```json
{
  "id": "uuid",
  "platform": "linkedin",
  "handle": "andrewyng",
  "created_at": "2024-04-19T12:00:00Z"
}
```

---

## 🚀 Full Command Sequence

```bash
# 1. Install dependencies (one time)
pip install -r requirements.txt
cd trend-platform && npm install && cd ..

# 2. Run everything
python main.py

# OR run individual steps:
python run_scraper.py    # Scrape + store
python trend_engine.py   # Detect trends
cd trend-platform && npm run dev  # Start dashboard
```

---

## ✨ Features Enabled

✅ **Real-time scraping** - Gets latest posts from 3 platforms
✅ **Semantic embeddings** - 384-dim vectors for intelligent search
✅ **Direct Supabase storage** - No JSON files to manage
✅ **Trend detection** - AI finds emerging topics
✅ **Beautiful dashboard** - View trends & posts
✅ **RAG Q&A** - Ask questions, get answers with sources
✅ **Profile management** - Add/remove accounts to track

---

## 🎯 Next: Run It!

Just do:
```bash
python main.py
```

That's it! Everything else happens automatically.

Your data will be live in Supabase, and the dashboard will show everything at http://localhost:3000 ✨
