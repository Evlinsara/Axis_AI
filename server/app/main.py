
import os
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, UploadFile, File
from pypdf import PdfReader
from docx import Document
from io import BytesIO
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
class DocumentTransformRequest(BaseModel):
    content: str
    instruction: str = ""
    language: str = ""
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
    
@app.post("/api/documents/extract")
async def extract_document(file: UploadFile = File(...)):
    filename = file.filename or ""
    extension = filename.lower().rsplit(".", 1)[-1]

    if extension not in ["pdf", "docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    try:
        file_content = await file.read()

        if not file_content:
            raise HTTPException(
                status_code=400,
                detail="The uploaded file is empty."
            )

        if len(file_content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="File size must not exceed 10 MB."
            )

        extracted_text = ""

        if extension == "pdf":
            pdf = PdfReader(BytesIO(file_content))

            extracted_text = "\n".join(
                page.extract_text() or ""
                for page in pdf.pages
            )

        elif extension == "docx":
            document = Document(BytesIO(file_content))

            extracted_text = "\n".join(
                paragraph.text
                for paragraph in document.paragraphs
            )

        if not extracted_text.strip():
            return {
                "success": True,
                "filename": filename,
                "extracted_text": "",
                "message": "No readable text found. This may be a scanned document requiring OCR."
            }

        return {
            "success": True,
            "filename": filename,
            "extracted_text": extracted_text,
            "message": "Document text extracted successfully!"
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Document Extraction Error:", str(e))
        raise HTTPException(
            status_code=500,
            detail="Could not extract text from the uploaded document."
        )
@app.post("/api/documents/refine")
async def refine_document(request: DocumentTransformRequest):

    if not request.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide document content to refine."
        )

    if not request.instruction.strip():
        raise HTTPException(
            status_code=400,
            detail="Please describe how you want to improve the document."
        )

    instructions = f"""
    You are AXIS AI, an intelligent document refinement assistant.

    Improve the following document according to the user's instructions.

    DOCUMENT:
    {request.content}

    REFINEMENT INSTRUCTIONS:
    {request.instruction}

    PREFERENCES:
    {request.preferences}

    Requirements:
    - Preserve the original meaning and important information.
    - Apply the requested improvements carefully.
    - Improve clarity, grammar, structure and readability.
    - Maintain a professional and consistent writing style.
    - Return only the refined document.
    """

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=instructions
        )

        return {
            "success": True,
            "message": "Document refined successfully!",
            "generated_content": response.text
        }

    except Exception as e:
        print("Gemini Refinement Error:", str(e))
        raise HTTPException(
            status_code=500,
            detail="Document refinement failed. Please try again."
        )
@app.post("/api/documents/translate")
async def translate_document(request: DocumentTransformRequest):

    if not request.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Please provide document content to translate."
        )

    if not request.language.strip():
        raise HTTPException(
            status_code=400,
            detail="Please select a target language."
        )

    instructions = f"""
    You are AXIS AI, a professional document translation assistant.

    Translate the following document into {request.language}.

    DOCUMENT:
    {request.content}

    Requirements:
    - Preserve the original meaning and intent.
    - Maintain the document's structure and headings.
    - Keep names, dates, numbers and technical terms accurate.
    - Use natural, grammatically correct language.
    - Do not summarize or omit any information.
    - Return only the translated document.
    """

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=instructions
        )

        return {
            "success": True,
            "message": "Document translated successfully!",
            "generated_content": response.text
        }

    except Exception as e:
        print("Gemini Translation Error:", str(e))
        raise HTTPException(
            status_code=500,
            detail="Document translation failed. Please try again."
        )