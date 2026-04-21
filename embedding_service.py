"""
Embedding Service using Sentence Transformers
Generates embeddings for posts and sends to Next.js API for ingestion
"""

import os
import json
import requests
from typing import List, Dict
from sentence_transformers import SentenceTransformer
from dotenv import load_dotenv

load_dotenv()

# Load the embedding model (384 dimensions - lightweight but effective)
MODEL = SentenceTransformer('all-MiniLM-L6-v2')
INGEST_API_URL = os.getenv("INGEST_API_URL", "http://localhost:3000/api/ingest")


class EmbeddingService:
    """Generates embeddings and sends posts to ingestion API"""
    
    def __init__(self):
        self.model = MODEL
        
    def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        if not text or not isinstance(text, str):
            return [0.0] * 384
        
        # Truncate to reasonable length for embedding
        text = text[:512]
        embedding = self.model.encode(text, convert_to_numpy=True)
        return embedding.tolist()
    
    def process_posts(self, posts: List[Dict]) -> List[Dict]:
        """Add embeddings to posts"""
        processed = []
        
        for post in posts:
            if not all(key in post for key in ['platform', 'source', 'content', 'posted_at']):
                print(f"⚠️  Skipping invalid post: missing required fields")
                continue
            
            # Generate embedding from content
            embedding = self.generate_embedding(post['content'])
            
            processed.append({
                **post,
                'embedding': embedding
            })
            
            print(f"✅ Generated embedding for: {post['content'][:60]}...")
        
        return processed
    
    def send_to_ingest_api(self, posts: List[Dict]) -> bool:
        """Send posts with embeddings to Next.js ingestion API"""
        if not posts:
            print("⚠️  No posts to send")
            return False
        
        try:
            print(f"\n📤 Sending {len(posts)} posts to {INGEST_API_URL}")
            
            headers = {'Content-Type': 'application/json'}
            ingest_secret = os.getenv('INGEST_SECRET')
            if ingest_secret:
                headers['Authorization'] = f'Bearer {ingest_secret.strip()}'

            response = requests.post(
                INGEST_API_URL,
                json={'posts': posts},
                headers=headers,
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                stored = result.get('stored', result.get('inserted', 0))
                print(f"✅ Success! Stored rows: {stored} (received valid: {result.get('valid', '?')})")
                return True
            else:
                print(f"❌ API Error ({response.status_code}): {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Failed to send to API: {e}")
            return False


def process_and_upload_json(json_file: str):
    """Load JSON file, add embeddings, and upload to API"""
    if not os.path.exists(json_file):
        print(f"❌ File not found: {json_file}")
        return
    
    try:
        with open(json_file, 'r', encoding='utf-8') as f:
            posts = json.load(f)
        
        if not isinstance(posts, list):
            posts = [posts]
        
        print(f"\n📄 Loaded {len(posts)} posts from {json_file}")
        
        service = EmbeddingService()
        processed = service.process_posts(posts)
        
        success = service.send_to_ingest_api(processed)
        
        if success:
            print(f"\n✅ All posts processed and uploaded!")
        else:
            print(f"\n⚠️  Some posts may not have been uploaded")
            
    except json.JSONDecodeError:
        print(f"❌ Invalid JSON in {json_file}")
    except Exception as e:
        print(f"❌ Error processing file: {e}")


if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1:
        json_file = sys.argv[1]
    else:
        # Default: process latest output files
        for file in ['linkedin_posts.json', 'tweets_output.json', 'youtube_transcripts.json']:
            if os.path.exists(file):
                print(f"\n{'='*60}")
                print(f"Processing {file}...")
                print(f"{'='*60}")
                process_and_upload_json(file)
