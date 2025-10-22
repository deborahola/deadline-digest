from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
from parse import parse_pdf
from typing import Optional

app = FastAPI(title="Deadline Digest API", version="0.1.0")

# allow Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ParsedResponse(BaseModel):
    class_name: Optional[str]
    class_code_num: Optional[str]
    term: Optional[str]
    year: Optional[int]
    events: list

@app.post("/api/upload-syllabus", response_model=ParsedResponse)
async def upload_syllabus(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file")
    data = await file.read()
    try:
        result = parse_pdf(data, filename=file.filename)
        result["events"] = result.get("events") or []
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse PDF: {e}")

if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=5001, reload=True)
