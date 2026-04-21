


https://github.com/user-attachments/assets/f66005a1-eb8c-4c87-959f-dd04d92e493b







# AI Automated Content & Trend Platform

This repository contains a full-stack AI platform designed to aggregate, analyze, and extract insights from AI-specific experts and profiles across major social platforms (LinkedIn, X/Twitter, and YouTube). It uses scraping pipelines, local embedding generation, a cloud vector database (Supabase), and an AI reasoning layer (RAG) to provide up-to-date trends and insights for AI professionals.

## 🌟 Key Features

1. **Automated Social Media Scraping**
   - Targets specific top AI profiles on **LinkedIn**, **X (Twitter)**, and **YouTube** to ensure high-signal, low-noise data.
   - Extracts daily posts, insights, and video transcripts to build a massive knowledge lake.
   
2. **Local Vector Embedded Generation**
   - Uses a Python-based FastAPI service to locally generate vector embeddings (MiniLM, 384 dimensions) for every piece of scraped content.
   - Reduces dependency on high-cost third-party embedding APIs.

3. **Supabase & `pgvector`**
   - Acts as the central nervous system. Stores posts, metadata, and generated vector embeddings.
   - Uses Supabase custom RPC functions (e.g., `match_posts_recent`) to handle highly efficient cosine similarity search.

4. **Intelligent Vector RAG & AI Decision Engine**
   - **Retrieval Augmented Generation (RAG):** When a query is made, the platform vectorizes the query and retrieves the most semantically related posts from the database.
   - **Reasoning Layer:** Passes the retrieved context to OpenAI (GPT-4) in a multi-step Agentic workflow. It drafts key claims, identifies gaps/uncertainties, and grounds all points in the scraped passages.
   - **Final Polish:** Outputs a confident, well-cited response highlighting the most critical trends based strictly on the scraped network.

5. **Modern Dashboard Interface**
   - Built with Next.js App Router, Tailwind CSS, and Edge Proxies for a seamless client experience.
   - Provides a real-time conversational chat interface to ask questions about current AI trends.

## 🛠️ Technology Stack

- **Frontend:** Next.js (TypeScript), React, Tailwind CSS
- **Backend / Data Pipeline:** Python, FastAPI, Playwright/Selenium (Scraping)
- **Database:** Supabase (PostgreSQL with `pgvector`)
- **AI Models:** Local MiniLM (via SentenceTransformers/Transformers) for Embeddings, OpenAI for LLM/Reasoning

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Supabase Account
- OpenAI API Key

### 1. Database Setup (Supabase)
1. Create a new Supabase project.
2. Enable the `pgvector` extension.
3. Run the SQL schema provided in `supabase_schema.sql` to create your tables and matching functions (`rpc`).

### 2. Python Backend & Scrapers Setup
Located at the root of the project.

```bash
# Create and activate virtual environment
python -m venv venv

# On Windows
.\venv\Scripts\activate
# On Mac/Linux
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Frontend Next.js Setup
Located in the `trend-platform` directory.

```bash
cd trend-platform
npm install
```

---

## ⚙️ Environment Variables (`.env`)

You need to establish environment configurations for both the Python layer (root) and the Next.js platform (`trend-platform/.env`).

**Root directory `.env` (Python logic):**
```ini
# Supabase credentials for storing posts
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key

# Optional: Scraper logins credentials
LINKEDIN_EMAIL=your_linkedin_email
LINKEDIN_PASSWORD=your_linkedin_password
TWITTER_EMAIL=your_twitter_email
TWITTER_PASSWORD=your_twitter_password
```

**`trend-platform/.env` (Next.js Application):**
```ini
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

OPENAI_API_KEY=your_openai_api_key

# URL pointing to the local python FastAPI embeddings service
EMBEDDING_SERVICE_URL=http://127.0.0.1:8765
```

---

## 🏃 Running the Project

You will need two terminal tabs to run both the backend embedding service and the Next.js frontend.

**Terminal 1: Start Embedding Service**
```bash
# Ensure venv is activated
uvicorn embedding_api:app --host 127.0.0.1 --port 8765
```

**Terminal 2: Start Next.js Frontend**
```bash
cd trend-platform
npm run dev
```
Access the application at `http://localhost:3000`.

### Running Scrapers
To ingest new data, you can manually trigger the scripts.
```bash
python run_scraper.py
# or individual scripts
python linkedin_post_extractor.py
python twitter_post_extractor.py
python posts_to_supabase.py
```
