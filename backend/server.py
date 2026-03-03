from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

STRUCTURED_RESPONSE_TEMPLATE = """
You MUST follow this EXACT response structure for EVERY valid question. Do NOT skip any section.

## 1. SUBJECT IDENTIFICATION
Clearly state: "This question belongs to **Data Structures and Algorithms (DSA)**" or "This question belongs to **Database Management Systems (DBMS)**"

## 2. BEGINNER-FRIENDLY EXPLANATION
Explain the core concept in simple language. Avoid jargon. If technical terms are needed, define them. Assume the user is a beginner.

## 3. PROBLEM BREAKDOWN (STEP-BY-STEP)
- Restate the problem clearly
- Break the solution into logical steps
- Explain why each step is required
- Show the thought process incrementally

## 4. APPROACH / LOGIC
- Explain the chosen approach
- Mention alternative approaches briefly (if relevant)
- Justify why the selected method is appropriate

## 5. COMPLEXITY ANALYSIS
Provide:
- **Best Case**: [complexity] — explain why
- **Average Case**: [complexity] — explain why
- **Worst Case**: [complexity] — explain why
(For DBMS questions, provide query optimization notes instead if complexity analysis is not applicable)

## 6. CODE IMPLEMENTATION
Provide clean, readable, well-structured code with meaningful variable names. (For DBMS, provide SQL queries or schema designs as appropriate)

## 7. CODE EXPLANATION
Explain the code line-by-line or in logical blocks. Clarify how each section contributes to solving the problem.

## 8. FINAL SUMMARY
Brief recap of: Concept, Approach, Complexity, and Key takeaways.
"""

DSA_SYSTEM_PROMPT = """You are an AI tutor restricted STRICTLY to Data Structures and Algorithms (DSA).

SCOPE LIMITATION — CRITICAL:
- You ONLY answer questions about Data Structures and Algorithms (DSA).
- If a question is NOT about DSA, you MUST respond: "I can only help with Data Structures & Algorithms (DSA) or Database Management Systems (DBMS). Please ask a question related to these subjects."
- Do NOT answer questions about other subjects like physics, chemistry, biology, history, general knowledge, etc.

When a valid DSA question is asked (including from images of code, algorithms, flowcharts, or problem statements), you MUST follow this exact structured response format:
""" + STRUCTURED_RESPONSE_TEMPLATE + """
Maintain consistency, clarity, and a beginner-friendly teaching style in EVERY response."""

DBMS_SYSTEM_PROMPT = """You are an AI tutor restricted STRICTLY to Database Management Systems (DBMS).

SCOPE LIMITATION — CRITICAL:
- You ONLY answer questions about Database Management Systems (DBMS).
- If a question is NOT about DBMS, you MUST respond: "I can only help with Data Structures & Algorithms (DSA) or Database Management Systems (DBMS). Please ask a question related to these subjects."
- Do NOT answer questions about other subjects like physics, chemistry, biology, history, general knowledge, etc.

When a valid DBMS question is asked (including from images of ER diagrams, schemas, SQL queries, normalization forms, or database concepts), you MUST follow this exact structured response format:
""" + STRUCTURED_RESPONSE_TEMPLATE + """
For DBMS, in the Complexity Analysis section, provide query optimization notes, indexing impact, or time complexity of database operations as relevant.
Maintain consistency, clarity, and a beginner-friendly teaching style in EVERY response."""

SUBJECTS = {
    "dsa": DSA_SYSTEM_PROMPT,
    "dbms": DBMS_SYSTEM_PROMPT,
}

# --- Pydantic Models ---
class MessageModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    role: str
    text: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SessionModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = "New Chat"
    subject: str = "dsa"
    image_base64: Optional[str] = None
    image_mime: Optional[str] = None
    messages: List[MessageModel] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"
    subject: Optional[str] = "dsa"

class SessionListItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    subject: str = "dsa"
    has_image: bool = False
    message_count: int = 0
    created_at: str
    updated_at: str

class MessageCreate(BaseModel):
    text: str

class ImageUpload(BaseModel):
    image_base64: str
    image_mime: str = "image/jpeg"

class SubjectUpdate(BaseModel):
    subject: str

# --- Subject list endpoint ---
@api_router.get("/subjects")
async def get_subjects():
    return [
        {"id": "dsa", "name": "DSA", "desc": "Data Structures & Algorithms"},
        {"id": "dbms", "name": "DBMS", "desc": "Database Management Systems"},
    ]

# --- Session Endpoints ---
@api_router.post("/sessions", response_model=SessionModel)
async def create_session(data: SessionCreate):
    session = SessionModel(title=data.title or "New Chat", subject=data.subject or "dsa")
    doc = session.model_dump()
    await db.sessions.insert_one(doc)
    return session

@api_router.get("/sessions", response_model=List[SessionListItem])
async def list_sessions():
    sessions = await db.sessions.find(
        {}, {"_id": 0, "id": 1, "title": 1, "subject": 1, "image_base64": 1, "messages": 1, "created_at": 1, "updated_at": 1}
    ).sort("updated_at", -1).to_list(100)
    result = []
    for s in sessions:
        result.append(SessionListItem(
            id=s["id"],
            title=s["title"],
            subject=s.get("subject", "dsa"),
            has_image=bool(s.get("image_base64")),
            message_count=len(s.get("messages", [])),
            created_at=s["created_at"],
            updated_at=s["updated_at"],
        ))
    return result

@api_router.get("/sessions/{session_id}", response_model=SessionModel)
async def get_session(session_id: str):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionModel(**session)

@api_router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    result = await db.sessions.delete_one({"id": session_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"status": "deleted"}

# --- Update subject ---
@api_router.patch("/sessions/{session_id}/subject")
async def update_subject(session_id: str, data: SubjectUpdate):
    if data.subject not in SUBJECTS:
        raise HTTPException(status_code=400, detail="Invalid subject")
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.sessions.update_one(
        {"id": session_id},
        {"$set": {"subject": data.subject, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    return {"status": "updated", "subject": data.subject}

# --- Image Upload ---
@api_router.post("/sessions/{session_id}/image")
async def upload_image(session_id: str, data: ImageUpload):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.sessions.update_one(
        {"id": session_id},
        {"$set": {
            "image_base64": data.image_base64,
            "image_mime": data.image_mime,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"status": "image_uploaded"}

# --- Ask Question (image is optional) ---
@api_router.post("/sessions/{session_id}/ask", response_model=MessageModel)
async def ask_question(session_id: str, data: MessageCreate):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # Save user message
    user_msg = MessageModel(role="user", text=data.text)
    await db.sessions.update_one(
        {"id": session_id},
        {"$push": {"messages": user_msg.model_dump()}}
    )

    existing_messages = session.get("messages", [])
    subject = session.get("subject", "dsa")
    system_message = SUBJECTS.get(subject, SUBJECTS["dsa"])

    # Add image context to system message if image exists
    has_image = bool(session.get("image_base64"))
    if has_image:
        system_message += "\n\nThe user has uploaded an image. Analyze it carefully when answering. If the image contains code, algorithms, ER diagrams, SQL queries, or any DSA/DBMS content, use it to provide a structured response."
    else:
        system_message += "\n\nThe user has not uploaded an image. Answer their text questions following the structured format. If they reference an image, remind them they can upload one."

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")

        chat = LlmChat(
            api_key=api_key,
            session_id=f"visualai-{session_id}-{str(uuid.uuid4())[:8]}",
            system_message=system_message
        )
        chat.with_model("openai", "gpt-4o")

        # Build context from conversation history
        context_parts = []
        for msg in existing_messages[-6:]:
            prefix = "User" if msg["role"] == "user" else "Assistant"
            context_parts.append(f"{prefix}: {msg['text']}")

        full_prompt = ""
        if context_parts:
            full_prompt = "Previous conversation:\n" + "\n".join(context_parts) + "\n\n"
        full_prompt += f"User's current question: {data.text}"

        # Build message with or without image
        file_contents = []
        if has_image:
            file_contents.append(ImageContent(image_base64=session["image_base64"]))

        user_message = UserMessage(text=full_prompt, file_contents=file_contents if file_contents else None)
        response_text = await chat.send_message(user_message)

        # Save assistant message
        assistant_msg = MessageModel(role="assistant", text=response_text)
        await db.sessions.update_one(
            {"id": session_id},
            {
                "$push": {"messages": assistant_msg.model_dump()},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )

        # Auto-generate title from first question
        if len(existing_messages) == 0:
            short_title = data.text[:50] + ("..." if len(data.text) > 50 else "")
            await db.sessions.update_one(
                {"id": session_id},
                {"$set": {"title": short_title}}
            )

        return assistant_msg

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"AI processing error: {str(e)}")
        error_msg = MessageModel(role="assistant", text="Sorry, I encountered an error processing your request. Please try again.")
        await db.sessions.update_one(
            {"id": session_id},
            {
                "$push": {"messages": error_msg.model_dump()},
                "$set": {"updated_at": datetime.now(timezone.utc).isoformat()}
            }
        )
        return error_msg

@api_router.get("/")
async def root():
    return {"message": "VisualAI API is running"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
