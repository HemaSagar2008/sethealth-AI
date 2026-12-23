from __future__ import annotations

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
import jwt

from app.config import JWT_ALGORITHM, JWT_SECRET_KEY
from app.database import get_db
from app.models import ChatbotConversation, ChatbotMessage, User
from app.schemas import (
    ChatConversationResponse,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatReplyEnvelope,
)
from app.security import bearer_scheme, get_current_user
from app.services.chatbot_service import (
    _resolve_runtime_ai,
    generate_chat_reply,
    is_ai_configured,
)

router = APIRouter(prefix="/api/chat", tags=["AI Health Assistant"])


def _optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User | None:
    if not credentials or not credentials.credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id = int(payload.get("sub"))
    except (jwt.PyJWTError, TypeError, ValueError):
        return None
    return db.query(User).filter(User.id == user_id, User.is_active == True).first()


@router.get("/status")
def chat_status() -> dict:
    provider, api_key, model = _resolve_runtime_ai()
    configured = bool(api_key)
    return {
        "ai_provider_configured": configured,
        "provider": provider if configured else None,
        "model": model if configured else None,
        "mode": f"ai_api_{provider}" if configured else "safe_fallback",
        "message": (
            f"Live AI API connected via {provider.upper()} ({model})."
            if configured
            else "No AI API key configured on server — running in safe educational fallback mode."
        ),
    }


@router.get("/conversations", response_model=list[ChatConversationResponse])
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChatConversationResponse]:
    convs = (
        db.query(ChatbotConversation)
        .filter(ChatbotConversation.user_id == current_user.id)
        .order_by(ChatbotConversation.updated_at.desc())
        .all()
    )
    return [
        ChatConversationResponse(
            id=c.id,
            title=c.title,
            created_at=c.created_at,
            updated_at=c.updated_at,
            message_count=len(c.messages),
        )
        for c in convs
    ]


@router.get("/conversations/{conversation_id}/messages", response_model=list[ChatMessageResponse])
def get_conversation_messages(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChatMessageResponse]:
    conv = (
        db.query(ChatbotConversation)
        .filter(
            ChatbotConversation.id == conversation_id,
            ChatbotConversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return [
        ChatMessageResponse(
            id=m.id,
            conversation_id=m.conversation_id,
            sender=m.sender,
            content=m.content,
            response_mode=m.response_mode,
            safety_flag=m.safety_flag,
            created_at=m.created_at,
        )
        for m in conv.messages
    ]


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    conv = (
        db.query(ChatbotConversation)
        .filter(
            ChatbotConversation.id == conversation_id,
            ChatbotConversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    db.delete(conv)
    db.commit()


@router.post("/message", response_model=ChatReplyEnvelope)
async def send_chat_message(
    payload: ChatMessageRequest,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(_optional_user),
) -> ChatReplyEnvelope:
    user_text = payload.message.strip()
    if not user_text:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Message cannot be empty.")

    # Guest preview mode (not saved to DB)
    if current_user is None:
        reply_text, mode, safety_flag = await generate_chat_reply(
            user_text, [], language=payload.language
        )
        now = datetime.now(timezone.utc)
        return ChatReplyEnvelope(
            conversation_id=0,
            user_message=ChatMessageResponse(
                id=0,
                conversation_id=0,
                sender="user",
                content=user_text,
                response_mode="user",
                safety_flag=None,
                created_at=now,
            ),
            assistant_message=ChatMessageResponse(
                id=0,
                conversation_id=0,
                sender="assistant",
                content=reply_text,
                response_mode=mode,
                safety_flag=safety_flag,
                created_at=now,
            ),
            ai_provider_configured=is_ai_configured(),
        )

    # Authenticated persisted conversation
    conv: ChatbotConversation | None = None
    if payload.conversation_id:
        conv = (
            db.query(ChatbotConversation)
            .filter(
                ChatbotConversation.id == payload.conversation_id,
                ChatbotConversation.user_id == current_user.id,
            )
            .first()
        )
        if not conv:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    else:
        title = user_text[:60] + ("..." if len(user_text) > 60 else "")
        conv = ChatbotConversation(user_id=current_user.id, title=title)
        db.add(conv)
        db.flush()

    history = [{"sender": m.sender, "content": m.content} for m in conv.messages[-10:]]

    user_msg = ChatbotMessage(
        conversation_id=conv.id,
        sender="user",
        content=user_text,
        response_mode="user",
    )
    db.add(user_msg)
    db.flush()

    reply_text, mode, safety_flag = await generate_chat_reply(
        user_text, history, language=payload.language
    )

    bot_msg = ChatbotMessage(
        conversation_id=conv.id,
        sender="assistant",
        content=reply_text,
        response_mode=mode,
        safety_flag=safety_flag,
    )
    db.add(bot_msg)
    conv.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)

    return ChatReplyEnvelope(
        conversation_id=conv.id,
        user_message=ChatMessageResponse(
            id=user_msg.id,
            conversation_id=user_msg.conversation_id,
            sender="user",
            content=user_msg.content,
            response_mode=user_msg.response_mode,
            safety_flag=user_msg.safety_flag,
            created_at=user_msg.created_at,
        ),
        assistant_message=ChatMessageResponse(
            id=bot_msg.id,
            conversation_id=bot_msg.conversation_id,
            sender="assistant",
            content=bot_msg.content,
            response_mode=bot_msg.response_mode,
            safety_flag=bot_msg.safety_flag,
            created_at=bot_msg.created_at,
        ),
        ai_provider_configured=is_ai_configured(),
    )
