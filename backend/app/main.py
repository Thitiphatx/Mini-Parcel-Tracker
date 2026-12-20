from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from app.database import Base, engine
from app.routers import parcels
from fastapi.middleware.cors import CORSMiddleware
from app.schemas.api_response import ApiResponse, ErrorResponse
from app.redis import create_redis_client

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        
    redis_client = create_redis_client()
    app.state.redis = redis_client
    
    try:
        yield
    finally:
        await redis_client.aclose()
        await engine.dispose()


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "PATCH"],
    allow_headers=["*"],
)
app.include_router(parcels.router)


@app.exception_handler(RequestValidationError)
async def request_validation_error(request, exc: RequestValidationError):
    error = exc.errors()[0]
    location = ".".join(str(part) for part in error["loc"])
    response = ApiResponse(
        success=False,
        error=ErrorResponse(code="VALIDATION_ERROR", message=f"{location}: {error['msg']}"),
    )
    return JSONResponse(status_code=422, content=response.model_dump(mode="json"))

