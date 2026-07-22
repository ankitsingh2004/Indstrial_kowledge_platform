from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import os, json, shutil, time
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

from .database.connection import get_db, init_db
from .database.models import User, Document, QueryLog, Equipment, Conversation, Message
from .services.auth_service import authenticate_user, create_user, create_access_token, get_current_user
from .services.rag_service import process_document, search_documents, generate_rag_answer, generate_document_summary

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./server/uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="Industrial Knowledge Intelligence Platform", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize DB on startup
@app.on_event("startup")
async def startup():
    init_db()
    # Create default admin user
    db_gen = get_db()
    db = next(db_gen)
    try:
        existing = db.query(User).filter(User.username == "admin").first()
        if not existing:
            create_user(db, "admin", "admin@industrial.ai", "admin123", "System Administrator", "admin")
            create_user(db, "engineer", "engineer@industrial.ai", "eng123", "Lead Engineer", "user")
        # Add sample equipment
        if db.query(Equipment).count() == 0:
            sample_equipment = [
                Equipment(equipment_id="P-101", name="Centrifugal Pump", category="Pump", description="Main process pump for fluid transfer", location="Unit-A", manufacturer="Grundfos", maintenance_interval_days=90),
                Equipment(equipment_id="P-102", name="Booster Pump", category="Pump", description="Secondary booster pump", location="Unit-B", manufacturer="KSB", maintenance_interval_days=60),
                Equipment(equipment_id="V-201", name="Control Valve", category="Valve", description="Process control valve", location="Unit-A", manufacturer="Emerson", maintenance_interval_days=180),
                Equipment(equipment_id="M-301", name="Induction Motor", category="Motor", description="Main drive motor 75kW", location="Unit-C", manufacturer="Siemens", maintenance_interval_days=365),
                Equipment(equipment_id="HX-401", name="Heat Exchanger", category="Heat Exchanger", description="Shell and tube heat exchanger", location="Unit-D", maintenance_interval_days=180),
            ]
            for eq in sample_equipment:
                db.add(eq)
            db.commit()
    except Exception as e:
        print(f"Startup error: {e}")
    finally:
        db.close()

# ─────────── Auth dependency ───────────
async def get_auth_user(authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.split(" ")[1]
    user = get_current_user(db, token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    return user

# ─────────── Auth Routes ───────────
class LoginRequest(BaseModel):
    username: str
    password: str

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str
    full_name: str = ""

@app.post("/api/auth/login")
async def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, req.username, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    token = create_access_token({"sub": user.username})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "username": user.username, "email": user.email, "full_name": user.full_name, "role": user.role}
    }

@app.post("/api/auth/register")
async def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == req.username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = create_user(db, req.username, req.email, req.password, req.full_name)
    token = create_access_token({"sub": user.username})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user.id, "username": user.username, "email": user.email, "full_name": user.full_name, "role": user.role}
    }

@app.get("/api/auth/me")
async def get_me(current_user: User = Depends(get_auth_user)):
    return {"id": current_user.id, "username": current_user.username, "email": current_user.email, "full_name": current_user.full_name, "role": current_user.role}

# ─────────── Dashboard ───────────
@app.get("/api/dashboard")
async def get_dashboard(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    total_docs = db.query(Document).count()
    manuals = db.query(Document).filter(Document.doc_type == "Manual").count()
    sops = db.query(Document).filter(Document.doc_type == "SOP").count()
    equipment_count = db.query(Equipment).count()
    total_queries = db.query(QueryLog).count()
    
    recent_docs = db.query(Document).order_by(Document.upload_date.desc()).limit(5).all()
    recent_queries = db.query(QueryLog).order_by(QueryLog.created_at.desc()).limit(5).all()
    
    # Monthly query stats (mock)
    monthly_data = [
        {"month": "Jan", "queries": 45, "docs": 12},
        {"month": "Feb", "queries": 72, "docs": 18},
        {"month": "Mar", "queries": 98, "docs": 25},
        {"month": "Apr", "queries": 134, "docs": 31},
        {"month": "May", "queries": 167, "docs": 38},
        {"month": "Jun", "queries": total_queries + 45, "docs": total_docs + 5},
    ]
    
    return {
        "stats": {
            "total_documents": total_docs,
            "uploaded_manuals": manuals,
            "sop_documents": sops,
            "equipment_count": equipment_count,
            "ai_queries": total_queries,
            "ready_documents": db.query(Document).filter(Document.status == "ready").count()
        },
        "recent_documents": [
            {"id": d.id, "filename": d.original_filename, "type": d.doc_type, "status": d.status, "upload_date": d.upload_date.isoformat(), "size": d.file_size}
            for d in recent_docs
        ],
        "recent_queries": [
            {"question": q.question[:60] + "...", "created_at": q.created_at.isoformat(), "confidence": q.confidence_score}
            for q in recent_queries
        ],
        "monthly_data": monthly_data,
        "doc_types": [
            {"name": "Manuals", "value": max(manuals, 0)},
            {"name": "SOPs", "value": max(sops, 0)},
            {"name": "Drawings", "value": db.query(Document).filter(Document.doc_type == "Drawing").count()},
            {"name": "Reports", "value": db.query(Document).filter(Document.doc_type == "Report").count()},
            {"name": "Other", "value": max(total_docs - manuals - sops, 0)}
        ]
    }

# ─────────── Document Routes ───────────
@app.post("/api/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    doc_type: str = Form("Manual"),
    current_user: User = Depends(get_auth_user),
    db: Session = Depends(get_db)
):
    allowed_types = ['pdf', 'docx', 'txt']
    file_ext = file.filename.split('.')[-1].lower()
    if file_ext not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type not supported. Allowed: {allowed_types}")
    
    max_size = int(os.getenv("MAX_UPLOAD_SIZE_MB", "50")) * 1024 * 1024
    content = await file.read()
    if len(content) > max_size:
        raise HTTPException(status_code=400, detail="File too large")
    
    # Save file
    safe_filename = f"{int(time.time())}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(UPLOAD_DIR, safe_filename)
    with open(file_path, 'wb') as f:
        f.write(content)
    
    # Create DB record
    doc = Document(
        filename=safe_filename,
        original_filename=file.filename,
        file_size=len(content),
        file_type=file_ext,
        doc_type=doc_type,
        status="processing",
        owner_id=current_user.id
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    
    # Process in background
    background_tasks.add_task(process_document, doc.id, file_path, file_ext, db)
    
    return {"id": doc.id, "filename": file.filename, "status": "processing", "message": "Document uploaded and processing started"}

@app.get("/api/documents")
async def list_documents(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.upload_date.desc()).all()
    return [
        {
            "id": d.id, "filename": d.original_filename, "file_type": d.file_type,
            "doc_type": d.doc_type, "status": d.status, "file_size": d.file_size,
            "total_chunks": d.total_chunks, "page_count": d.page_count,
            "upload_date": d.upload_date.isoformat(), "summary": d.summary,
            "key_points": json.loads(d.key_points) if d.key_points else [],
            "equipment_list": json.loads(d.equipment_list) if d.equipment_list else []
        }
        for d in docs
    ]

@app.get("/api/documents/{doc_id}")
async def get_document(doc_id: int, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "id": doc.id, "filename": doc.original_filename, "file_type": doc.file_type,
        "doc_type": doc.doc_type, "status": doc.status, "file_size": doc.file_size,
        "total_chunks": doc.total_chunks, "page_count": doc.page_count,
        "upload_date": doc.upload_date.isoformat(), "summary": doc.summary,
        "key_points": json.loads(doc.key_points) if doc.key_points else [],
        "equipment_list": json.loads(doc.equipment_list) if doc.equipment_list else []
    }

@app.delete("/api/documents/{doc_id}")
async def delete_document(doc_id: int, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    # Delete file
    file_path = os.path.join(UPLOAD_DIR, doc.filename)
    if os.path.exists(file_path):
        os.remove(file_path)
    # Delete embeddings
    emb_dir = os.path.join(os.getenv("EMBEDDINGS_DIR", "./server/embeddings"), str(doc_id))
    if os.path.exists(emb_dir):
        shutil.rmtree(emb_dir)
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}

# ─────────── AI Chat ───────────
class ChatRequest(BaseModel):
    question: str
    document_ids: Optional[List[int]] = None
    conversation_id: Optional[int] = None

@app.post("/api/chat")
async def chat(req: ChatRequest, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    start = time.time()
    
    # Get available documents
    if req.document_ids:
        doc_ids = req.document_ids
    else:
        docs = db.query(Document).filter(Document.status == "ready").all()
        doc_ids = [d.id for d in docs]
    
    if not doc_ids:
        return {
            "answer": "No documents available for search. Please upload and process documents first.",
            "sources": [], "confidence_score": 0, "response_time_ms": 0, "follow_up_questions": []
        }
    
    # Get conversation history
    history = []
    if req.conversation_id:
        msgs = db.query(Message).filter(Message.conversation_id == req.conversation_id).order_by(Message.created_at).all()
        history = [{"role": m.role, "content": m.content} for m in msgs[-8:]]
    
    # Search documents
    context_chunks = search_documents(req.question, doc_ids, db=db)
    
    # Generate answer
    result = generate_rag_answer(req.question, context_chunks, history)
    
    # Log query
    log = QueryLog(
        question=req.question,
        answer=result["answer"],
        sources=json.dumps(result["sources"]),
        confidence_score=result["confidence_score"],
        response_time_ms=result["response_time_ms"],
        document_ids=json.dumps(doc_ids),
        user_id=current_user.id
    )
    db.add(log)
    
    # Save to conversation
    if req.conversation_id:
        user_msg = Message(conversation_id=req.conversation_id, role="user", content=req.question)
        ai_msg = Message(conversation_id=req.conversation_id, role="assistant", content=result["answer"], sources=json.dumps(result["sources"]))
        db.add(user_msg)
        db.add(ai_msg)
    
    db.commit()
    return result

@app.post("/api/conversations")
async def create_conversation(title: str = "New Conversation", current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    conv = Conversation(user_id=current_user.id, title=title)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return {"id": conv.id, "title": conv.title, "created_at": conv.created_at.isoformat()}

@app.get("/api/conversations")
async def list_conversations(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    convs = db.query(Conversation).filter(Conversation.user_id == current_user.id).order_by(Conversation.created_at.desc()).all()
    return [{"id": c.id, "title": c.title, "created_at": c.created_at.isoformat()} for c in convs]

# ─────────── Document Summary ───────────
@app.get("/api/documents/{doc_id}/summary")
async def get_document_summary(doc_id: int, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "short_summary": doc.summary or "Processing...",
        "key_points": json.loads(doc.key_points) if doc.key_points else [],
        "equipment_list": json.loads(doc.equipment_list) if doc.equipment_list else [],
        "doc_type": doc.doc_type,
        "page_count": doc.page_count,
        "total_chunks": doc.total_chunks
    }

# ─────────── Equipment Routes ───────────
@app.get("/api/equipment")
async def list_equipment(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    equipment = db.query(Equipment).all()
    return [
        {
            "id": e.id, "equipment_id": e.equipment_id, "name": e.name,
            "category": e.category, "description": e.description, "location": e.location,
            "manufacturer": e.manufacturer, "maintenance_interval_days": e.maintenance_interval_days
        }
        for e in equipment
    ]

@app.get("/api/equipment/{equipment_id}")
async def get_equipment(equipment_id: str, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    eq = db.query(Equipment).filter(Equipment.equipment_id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found")
    
    # Get AI recommendations
    docs = db.query(Document).filter(Document.status == "ready").all()
    doc_ids = [d.id for d in docs]
    recommendations = []
    if doc_ids:
        chunks = search_documents(f"maintenance procedure for {equipment_id} {eq.name}", doc_ids, top_k=3, db=db)
        if chunks:
            result = generate_rag_answer(f"What are the maintenance recommendations for {equipment_id}?", chunks)
            recommendations = [result["answer"]]
    
    return {
        "id": eq.id, "equipment_id": eq.equipment_id, "name": eq.name,
        "category": eq.category, "description": eq.description, "location": eq.location,
        "manufacturer": eq.manufacturer, "model_number": eq.model_number,
        "maintenance_interval_days": eq.maintenance_interval_days,
        "ai_recommendations": recommendations
    }

# ─────────── Search ───────────
class SearchRequest(BaseModel):
    query: str
    doc_type: Optional[str] = None

@app.post("/api/search")
async def smart_search(req: SearchRequest, current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.status == "ready")
    if req.doc_type:
        docs = docs.filter(Document.doc_type == req.doc_type)
    docs = docs.all()
    doc_ids = [d.id for d in docs]
    
    if not doc_ids:
        return {"results": [], "message": "No documents available"}
    
    chunks = search_documents(req.query, doc_ids, top_k=10, db=db)
    return {
        "results": chunks,
        "total": len(chunks),
        "query": req.query
    }

# ─────────── Analytics ───────────
@app.get("/api/analytics")
async def get_analytics(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    queries = db.query(QueryLog).order_by(QueryLog.created_at.desc()).limit(100).all()
    avg_response = sum(q.response_time_ms or 0 for q in queries) / max(len(queries), 1)
    avg_confidence = sum(q.confidence_score or 0 for q in queries) / max(len(queries), 1)
    
    # Top questions
    question_freq = {}
    for q in queries:
        words = q.question.lower().split()
        for word in words:
            if len(word) > 4:
                question_freq[word] = question_freq.get(word, 0) + 1
    top_terms = sorted(question_freq.items(), key=lambda x: x[1], reverse=True)[:10]
    
    return {
        "total_queries": db.query(QueryLog).count(),
        "avg_response_time_ms": round(avg_response, 0),
        "avg_confidence_score": round(avg_confidence, 1),
        "total_documents": db.query(Document).count(),
        "ready_documents": db.query(Document).filter(Document.status == "ready").count(),
        "top_search_terms": [{"term": t, "count": c} for t, c in top_terms],
        "recent_queries": [
            {"question": q.question[:80], "confidence": q.confidence_score, "time_ms": q.response_time_ms, "created_at": q.created_at.isoformat()}
            for q in queries[:10]
        ]
    }

# ─────────── Admin Routes ───────────
@app.get("/api/admin/users")
async def list_users(current_user: User = Depends(get_auth_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    users = db.query(User).all()
    return [{"id": u.id, "username": u.username, "email": u.email, "full_name": u.full_name, "role": u.role, "is_active": u.is_active, "created_at": u.created_at.isoformat()} for u in users]

@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "1.0.0", "timestamp": datetime.utcnow().isoformat()}
