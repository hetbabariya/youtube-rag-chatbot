from fastapi import FastAPI
from api.routes import router
from config import config
import uvicorn
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI()

# Allow calls from the extension and local web UIs.
# (You can tighten this later to your exact chrome-extension://<id> origin.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

@app.on_event("startup")
async def startup_event():
    print("Starting up...")

@app.on_event("shutdown")
async def shutdown_event():
    print("Shutting down...")
    
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)