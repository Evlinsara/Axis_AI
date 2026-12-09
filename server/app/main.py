
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Dict, List, Any
from google import genai

# Load environment variables
ENV_PATH = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# Initialize Gemini
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY is missing from the .env file")

client = genai.Client(api_key=api_key)

app = FastAPI(
    title="AXIS AI",
    description="Agentic Multimodal Framework for Intelligent Office Workflow Automation",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class DocumentRequest(BaseModel):
    task: str
    template: str
    prompt: str
    files: List[str] = Field(default_factory=list)
    preferences: Dict[str, Any] = Field(default_factory=dict)


@app.get("/")
def home():
    return {
        "message": "Welcome to AXIS AI!",
        "status": "Backend is running successfully"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/api/documents/generate")
async def generate_document(request: DocumentRequest):

    if not request.prompt.strip():
        raise HTTPException(
            status_code=400,
            detail="Please enter a prompt."
        )

    instructions = f"""
    You are AXIS AI, an intelligent office document generation assistant.

    Generate a complete, professional document based on the user's request.

    Task: {request.task}
    Document Template: {request.template}
    User Prompt: {request.prompt}

    User Preferences:
    {request.preferences}

    Requirements:
    - Follow the selected document template.
    - Apply the requested tone, style and audience.
    - Organize the content using appropriate headings.
    - Ensure clarity, correctness and professional formatting.
    - Generate complete and useful content.
    """

    try:
        response = client.models.generate_content(
    model="gemini-3.5-flash-lite",
    contents=instructions
)
        return {
            "success": True,
            "message": "Document generated successfully!",
            "generated_content": response.text
        }

    except Exception as e:
        print("Gemini API Error:", str(e))
        raise HTTPException(
            status_code=500,
            detail="AI document generation failed. Please check the backend logs."
        )
