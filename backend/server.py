from fastapi import FastAPI, APIRouter, UploadFile, File, Form
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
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

# --- Pydantic Models ---
class MessageModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    role: str  # "user" or "assistant"
    text: str
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SessionModel(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = "New Chat"
    image_base64: Optional[str] = None
    image_mime: Optional[str] = None
    messages: List[MessageModel] = []
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    updated_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"

class SessionListItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    title: str
    has_image: bool = False
    message_count: int = 0
    created_at: str
    updated_at: str

class MessageCreate(BaseModel):
    text: str

class ImageUpload(BaseModel):
    image_base64: str
    image_mime: str = "image/jpeg"

# --- Session Endpoints ---
@api_router.post("/sessions", response_model=SessionModel)
async def create_session(data: SessionCreate):
    session = SessionModel(title=data.title or "New Chat")
    doc = session.model_dump()
    await db.sessions.insert_one(doc)
    return session

@api_router.get("/sessions", response_model=List[SessionListItem])
async def list_sessions():
    sessions = await db.sessions.find(
        {}, {"_id": 0, "id": 1, "title": 1, "image_base64": 1, "messages": 1, "created_at": 1, "updated_at": 1}
    ).sort("updated_at", -1).to_list(100)
    result = []
    for s in sessions:
        result.append(SessionListItem(
            id=s["id"],
            title=s["title"],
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
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionModel(**session)

@api_router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    result = await db.sessions.delete_one({"id": session_id})
    if result.deleted_count == 0:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Session not found")
    return {"status": "deleted"}

# --- Image Upload ---
@api_router.post("/sessions/{session_id}/image")
async def upload_image(session_id: str, data: ImageUpload):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        from fastapi import HTTPException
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

# --- Ask Question ---
@api_router.post("/sessions/{session_id}/ask", response_model=MessageModel)
async def ask_question(session_id: str, data: MessageCreate):
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.get("image_base64"):
        from fastapi import HTTPException
        raise HTTPException(status_code=400, detail="No image uploaded for this session. Please upload an image first.")

    # Save user message
    user_msg = MessageModel(role="user", text=data.text)
    await db.sessions.update_one(
        {"id": session_id},
        {"$push": {"messages": user_msg.model_dump()}}
    )

    # Build conversation history for context
    existing_messages = session.get("messages", [])

    try:
        api_key = os.environ.get("EMERGENT_LLM_KEY")
        if not api_key:
            from fastapi import HTTPException
            raise HTTPException(status_code=500, detail="LLM API key not configured")

        chat = LlmChat(
            api_key=api_key,
            session_id=f"visualai-{session_id}-{str(uuid.uuid4())[:8]}",
            system_message="You are VisualAI, an intelligent image analysis assistant. You analyze images and answer questions about them accurately and helpfully. Provide detailed, informative responses about the visual content. If the user asks about something not visible in the image, politely let them know."
        )
        chat.with_model("openai", "gpt-4o")

        # Build image content
        image_content = ImageContent(image_base64=session["image_base64"])

        # Build the prompt with conversation context
        context_parts = []
        for msg in existing_messages[-6:]:  # Last 6 messages for context
            prefix = "User" if msg["role"] == "user" else "Assistant"
            context_parts.append(f"{prefix}: {msg['text']}")

        full_prompt = ""
        if context_parts:
            full_prompt = "Previous conversation:\n" + "\n".join(context_parts) + "\n\n"
        full_prompt += f"User's current question: {data.text}"

        user_message = UserMessage(
            text=full_prompt,
            file_contents=[image_content]
        )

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

    except Exception as e:
        logger.error(f"AI processing error: {str(e)}")
        error_msg = MessageModel(role="assistant", text=f"Sorry, I encountered an error processing your request. Please try again.")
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
