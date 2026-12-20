from fastapi import Request
from app.config import REDIS_URL
import redis.asyncio as redis

def create_redis_client() -> redis.Redis:
    return redis.from_url(
        REDIS_URL,
        encoding="utf-8",
        decode_responses=True,
        max_connections=20
    )
    
def get_redis(request: Request) -> redis.Redis:
    return request.app.state.redis