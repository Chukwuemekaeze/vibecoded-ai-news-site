import asyncio
from typing import Optional
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
import httpx

app = FastAPI()

AI_KEYWORDS = [
    "ai", "artificial intelligence", "machine learning", "deep learning",
    "llm", "gpt", "claude", "openai", "anthropic", "gemini", "llama",
    "chatgpt", "neural", "diffusion", "transformer", "nvidia", "copilot",
    "agent", "rag", "fine-tun", "reinforcement learning", "generative",
    "midjourney", "stable diffusion", "hugging face", "mistral", "groq",
    "sora", "runway", "perplexity", "cursor", "devin", "sam altman",
    "robots", "robotics", "autonomous", "multimodal", "o1", "o3",
]

HN_BASE = "https://hacker-news.firebaseio.com/v0"


async def fetch_story(client: httpx.AsyncClient, story_id: int) -> Optional[dict]:
    try:
        r = await client.get(f"{HN_BASE}/item/{story_id}.json", timeout=8)
        return r.json()
    except Exception:
        return None


def is_ai_related(story: dict) -> bool:
    text = (story.get("title", "") + " " + story.get("url", "")).lower()
    return any(kw in text for kw in AI_KEYWORDS)


def extract_domain(url: str) -> str:
    try:
        from urllib.parse import urlparse
        host = urlparse(url).netloc
        return host.replace("www.", "")
    except Exception:
        return ""


@app.get("/api/news")
async def get_news():
    async with httpx.AsyncClient() as client:
        r = await client.get(f"{HN_BASE}/topstories.json", timeout=10)
        top_ids = r.json()[:300]

        tasks = [fetch_story(client, sid) for sid in top_ids]
        stories = await asyncio.gather(*tasks)

        ai_stories = [
            s for s in stories
            if s and s.get("type") == "story" and s.get("title") and is_ai_related(s)
        ]

        ai_stories.sort(key=lambda x: x.get("score", 0), reverse=True)

        return [
            {
                "rank": i + 1,
                "id": s["id"],
                "title": s["title"],
                "url": s.get("url", f"https://news.ycombinator.com/item?id={s['id']}"),
                "domain": extract_domain(s.get("url", "")),
                "score": s.get("score", 0),
                "comments": s.get("descendants", 0),
                "hn_url": f"https://news.ycombinator.com/item?id={s['id']}",
                "by": s.get("by", "unknown"),
                "time": s.get("time", 0),
            }
            for i, s in enumerate(ai_stories[:40])
        ]


app.mount("/", StaticFiles(directory="static", html=True), name="static")
