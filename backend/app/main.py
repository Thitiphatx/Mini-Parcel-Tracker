from contextlib import asynccontextmanager
from fastapi import FastAPI
from app.database import Base, engine
from app.models.parcel import Parcel
from app.routers import parcels

@asynccontextmanager
async def lifespan(app: FastAPI):
            
    Parcel.metadata.create_all(engine)
    yield


app = FastAPI(lifespan=lifespan)

app.include_router(parcels.router)

