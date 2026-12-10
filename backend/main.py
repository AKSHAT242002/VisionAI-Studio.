from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Literal, Optional
from uuid import uuid4
from pathlib import Path
import os, base64

app = FastAPI(title="VisionAI Studio Wan 2.2 API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
OUT = Path(os.getenv("OUTPUT_DIR", "outputs")); OUT.mkdir(exist_ok=True)
WAN_ENDPOINT = os.getenv("WAN_ENDPOINT", "").rstrip("/")
WAN_TOKEN = os.getenv("WAN_TOKEN", "")

class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=1800)
    mode: Literal["t2v", "i2v", "flf2v"] = "t2v"
    aspect_ratio: Literal["16:9", "9:16", "1:1"] = "16:9"
    duration_seconds: int = Field(default=5, ge=1, le=10)
    resolution: Literal["720p", "480p", "source"] = "720p"
    size_mode: Literal["preset", "source"] = "preset"
    source_width: Optional[int] = Field(default=None, ge=1, le=12000)
    source_height: Optional[int] = Field(default=None, ge=1, le=12000)
    end_source_width: Optional[int] = Field(default=None, ge=1, le=12000)
    end_source_height: Optional[int] = Field(default=None, ge=1, le=12000)
    image_data_url: Optional[str] = None
    start_frame_data_url: Optional[str] = None
    end_frame_data_url: Optional[str] = None

@app.get("/health")
def health():
    return {"status":"ok", "wan_configured": bool(WAN_ENDPOINT),
            "note":"Wan inference requires a separately running compatible GPU service."}

@app.post("/api/generate")
async def generate(req: GenerateRequest):
    if req.mode == "i2v" and not req.image_data_url:
        raise HTTPException(400, "Image-to-video requires a reference image.")
    if not WAN_ENDPOINT:
        raise HTTPException(503, "Wan 2.2 is not connected. Configure WAN_ENDPOINT for a compatible inference server.")
    # This connector intentionally requires an explicitly compatible adapter API.
    # Do not assume every hosted provider uses the same request/response schema.
    raise HTTPException(501, "A provider-specific Wan adapter is not configured. The app now sends original image dimensions and an automatic size mode; your GPU workflow adapter must map these to supported Wan dimensions. For first/last-frame mode, connect a compatible ComfyUI workflow.")
