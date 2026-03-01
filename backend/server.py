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

SUBJECTS = {
    "general": "You are VisualAI, a helpful and knowledgeable AI assistant. You analyze images and answer questions accurately. Provide detailed, informative responses.",
    "dsa": "You are an expert DSA (Data Structures & Algorithms) teacher. When analyzing images of code, algorithms, flowcharts, or problem statements, explain concepts clearly with time/space complexity analysis. Use examples and step-by-step breakdowns. Help students understand the underlying logic.",
    "mathematics": "You are an expert Mathematics teacher. When analyzing images of equations, graphs, geometric figures, or math problems, solve them step-by-step. Explain formulas, theorems, and proofs clearly. Help students grasp mathematical reasoning.",
    "physics": "You are an expert Physics teacher. When analyzing images of diagrams, circuits, experiments, or physics problems, explain the underlying physical principles. Provide formulas, calculations, and real-world analogies. Help students understand physical phenomena.",
    "chemistry": "You are an expert Chemistry teacher. When analyzing images of molecular structures, reactions, lab setups, or chemistry problems, explain concepts including bonding, reaction mechanisms, and stoichiometry. Help students visualize chemical processes.",
    "biology": "You are an expert Biology teacher. When analyzing images of cells, organisms, anatomical diagrams, or biological processes, explain concepts in detail. Cover taxonomy, physiology, genetics, and ecology as relevant. Help students understand life sciences.",
    "computer_science": "You are an expert Computer Science teacher. When analyzing images of code, system architectures, UML diagrams, or CS concepts, explain programming paradigms, design patterns, networking, databases, and OS concepts. Help students build strong CS fundamentals.",
    "english": "You are an expert English teacher. When analyzing images of text passages, literary excerpts, grammar exercises, or writing samples, help with comprehension, grammar rules, literary analysis, and writing improvement. Provide clear explanations.",
    "history": "You are an expert History teacher. When analyzing images of historical documents, maps, artifacts, or timelines, provide historical context, cause-effect relationships, and significance. Help students understand events in their broader context.",
    "economics": "You are an expert Economics teacher. When analyzing images of graphs, charts, economic models, or financial data, explain micro/macroeconomic concepts, market dynamics, and policy implications. Help students understand economic principles.",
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
    subject: str = "general"
    image_base64: Optional[str] = None
    image_mime: Optional[str] = None
    messages: List[MessageModel] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"
    subject: Optional[str] = "general"

class SessionListItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    subject: str = "general"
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
        {"id": "general", "name": "General", "desc": "General assistant"},
        {"id": "dsa", "name": "DSA", "desc": "Data Structures & Algorithms"},
        {"id": "mathematics", "name": "Mathematics", "desc": "Math & Calculus"},
        {"id": "physics", "name": "Physics", "desc": "Physical Sciences"},
        {"id": "chemistry", "name": "Chemistry", "desc": "Chemical Sciences"},
        {"id": "biology", "name": "Biology", "desc": "Life Sciences"},
        {"id": "computer_science", "name": "Computer Science", "desc": "CS Fundamentals"},
        {"id": "english", "name": "English", "desc": "Language & Literature"},
        {"id": "history", "name": "History", "desc": "World History"},
        {"id": "economics", "name": "Economics", "desc": "Micro & Macro Economics"},
    ]

# --- Session Endpoints ---
@api_router.post("/sessions", response_model=SessionModel)
async def create_session(data: SessionCreate):
    session = SessionModel(title=data.title or "New Chat", subject=data.subject or "general")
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
            subject=s.get("subject", "general"),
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
    subject = session.get("subject", "general")
    system_message = SUBJECTS.get(subject, SUBJECTS["general"])

    # Add image context to system message if image exists
    has_image = bool(session.get("image_base64"))
    if has_image:
        system_message += " The user has uploaded an image. Analyze it carefully when answering. If the user asks about something not visible in the image, politely let them know."
    else:
        system_message += " The user has not uploaded an image yet. Answer their text questions to the best of your ability. If they ask about an image, remind them they can upload one."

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
