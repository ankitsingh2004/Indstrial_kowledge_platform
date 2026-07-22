import os
import json
import re
import time
import hashlib
import numpy as np
from typing import List, Dict, Any, Optional, Tuple
from pathlib import Path
import fitz  # PyMuPDF
from docx import Document as DocxDocument
try:
    from google import genai as _genai_new
    _NEW_GENAI_SDK = True
except ImportError:
    import google.generativeai as _genai_old
    _NEW_GENAI_SDK = False
import faiss
from sqlalchemy.orm import Session
from ..database.models import Document, QueryLog

# Configure Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY and GEMINI_API_KEY != "your_gemini_api_key_here":
    if _NEW_GENAI_SDK:
        _genai_client = _genai_new.Client(api_key=GEMINI_API_KEY)
    else:
        _genai_old.configure(api_key=GEMINI_API_KEY)
        _genai_client = None
else:
    _genai_client = None

CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "1000"))
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "200"))
EMBEDDINGS_DIR = os.getenv("EMBEDDINGS_DIR", "./server/embeddings")
TOP_K_RESULTS = int(os.getenv("TOP_K_RESULTS", "5"))
EMBEDDING_DIM = 768  # Gemini embedding dimension

os.makedirs(EMBEDDINGS_DIR, exist_ok=True)

# In-memory FAISS index store: {doc_id: {"index": faiss_index, "chunks": [...], "metadata": [...]}}
_faiss_store: Dict[int, Dict] = {}

def extract_text_from_pdf(file_path: str) -> Tuple[str, int]:
    """Extract text from PDF using PyMuPDF"""
    doc = fitz.open(file_path)
    text_parts = []
    page_count = len(doc)
    for page_num, page in enumerate(doc):
        text = page.get_text()
        if text.strip():
            text_parts.append(f"[Page {page_num + 1}]\n{text}")
    doc.close()
    return "\n\n".join(text_parts), page_count

def extract_text_from_docx(file_path: str) -> Tuple[str, int]:
    """Extract text from DOCX"""
    doc = DocxDocument(file_path)
    paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
    return "\n\n".join(paragraphs), 1

def extract_text_from_txt(file_path: str) -> Tuple[str, int]:
    """Extract text from TXT"""
    with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
        return f.read(), 1

def extract_text(file_path: str, file_type: str) -> Tuple[str, int]:
    """Extract text based on file type"""
    ext = file_type.lower()
    if ext == 'pdf':
        return extract_text_from_pdf(file_path)
    elif ext in ['docx', 'doc']:
        return extract_text_from_docx(file_path)
    elif ext == 'txt':
        return extract_text_from_txt(file_path)
    return "", 0

def clean_text(text: str) -> str:
    """Clean and normalize extracted text"""
    # Remove excessive whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    # Remove special characters but keep punctuation
    text = re.sub(r'[^\x00-\x7F\n]', ' ', text)
    return text.strip()

def split_into_chunks(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[Dict]:
    """Split text into overlapping chunks"""
    chunks = []
    # Try to split by paragraphs first
    paragraphs = text.split('\n\n')
    current_chunk = ""
    current_start = 0
    char_pos = 0
    
    for para in paragraphs:
        if len(current_chunk) + len(para) > chunk_size and current_chunk:
            chunks.append({
                "text": current_chunk.strip(),
                "char_start": current_start,
                "chunk_index": len(chunks)
            })
            # Keep overlap
            words = current_chunk.split()
            overlap_words = words[-int(overlap/5):]
            current_chunk = " ".join(overlap_words) + "\n\n" + para
            current_start = char_pos - len(" ".join(overlap_words))
        else:
            current_chunk += "\n\n" + para if current_chunk else para
        char_pos += len(para)
    
    if current_chunk.strip():
        chunks.append({
            "text": current_chunk.strip(),
            "char_start": current_start,
            "chunk_index": len(chunks)
        })
    
    return chunks if chunks else [{"text": text[:chunk_size], "char_start": 0, "chunk_index": 0}]

def get_embedding(text: str) -> Optional[np.ndarray]:
    """Generate embedding using Gemini API"""
    try:
        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here" or _genai_client is None:
            # Mock embedding for demo
            np.random.seed(hash(text[:100]) % (2**32))
            return np.random.randn(EMBEDDING_DIM).astype(np.float32)
        
        if _NEW_GENAI_SDK:
            result = _genai_client.models.embed_content(
                model="text-embedding-004",
                contents=text,
            )
            return np.array(result.embeddings[0].values, dtype=np.float32)
        else:
            result = _genai_old.embed_content(
                model="models/text-embedding-004",
                content=text,
                task_type="retrieval_document"
            )
            return np.array(result['embedding'], dtype=np.float32)
    except Exception as e:
        print(f"Embedding error: {e}")
        np.random.seed(hash(text[:100]) % (2**32))
        return np.random.randn(EMBEDDING_DIM).astype(np.float32)

def get_query_embedding(text: str) -> Optional[np.ndarray]:
    """Generate query embedding"""
    try:
        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here" or _genai_client is None:
            np.random.seed(hash(text[:100]) % (2**32))
            return np.random.randn(EMBEDDING_DIM).astype(np.float32)
        
        if _NEW_GENAI_SDK:
            result = _genai_client.models.embed_content(
                model="text-embedding-004",
                contents=text,
            )
            return np.array(result.embeddings[0].values, dtype=np.float32)
        else:
            result = _genai_old.embed_content(
                model="models/text-embedding-004",
                content=text,
                task_type="retrieval_query"
            )
            return np.array(result['embedding'], dtype=np.float32)
    except Exception as e:
        print(f"Query embedding error: {e}")
        np.random.seed(hash(text[:100]) % (2**32))
        return np.random.randn(EMBEDDING_DIM).astype(np.float32)

def build_faiss_index(embeddings: List[np.ndarray]) -> faiss.IndexFlatIP:
    """Build FAISS index for a document"""
    index = faiss.IndexFlatIP(EMBEDDING_DIM)
    if embeddings:
        matrix = np.array(embeddings, dtype=np.float32)
        # Normalize for cosine similarity
        faiss.normalize_L2(matrix)
        index.add(matrix)
    return index

def save_faiss_index(doc_id: int, index: faiss.IndexFlatIP, chunks: List[Dict]):
    """Save FAISS index and chunks to disk"""
    doc_dir = os.path.join(EMBEDDINGS_DIR, str(doc_id))
    os.makedirs(doc_dir, exist_ok=True)
    faiss.write_index(index, os.path.join(doc_dir, "index.faiss"))
    with open(os.path.join(doc_dir, "chunks.json"), 'w') as f:
        json.dump(chunks, f)

def load_faiss_index(doc_id: int) -> Optional[Tuple[faiss.IndexFlatIP, List[Dict]]]:
    """Load FAISS index from disk"""
    doc_dir = os.path.join(EMBEDDINGS_DIR, str(doc_id))
    index_path = os.path.join(doc_dir, "index.faiss")
    chunks_path = os.path.join(doc_dir, "chunks.json")
    if not os.path.exists(index_path):
        return None
    index = faiss.read_index(index_path)
    with open(chunks_path, 'r') as f:
        chunks = json.load(f)
    return index, chunks

async def process_document(doc_id: int, file_path: str, file_type: str, db: Session) -> bool:
    """Full RAG processing pipeline for a document"""
    try:
        # Extract text
        raw_text, page_count = extract_text(file_path, file_type)
        if not raw_text.strip():
            db.query(Document).filter(Document.id == doc_id).update({"status": "failed"})
            db.commit()
            return False
        
        # Clean text
        clean = clean_text(raw_text)
        
        # Split into chunks
        chunks = split_into_chunks(clean)
        
        # Generate embeddings
        embeddings = []
        for chunk in chunks:
            emb = get_embedding(chunk["text"])
            if emb is not None:
                embeddings.append(emb)
                chunk["has_embedding"] = True
            else:
                chunk["has_embedding"] = False
        
        # Build and save FAISS index
        index = build_faiss_index(embeddings)
        save_faiss_index(doc_id, index, chunks)
        
        # Also keep in memory
        _faiss_store[doc_id] = {"index": index, "chunks": chunks}
        
        # Generate AI summary
        summary_data = generate_document_summary(clean[:3000], file_type)
        
        # Update document in DB
        db.query(Document).filter(Document.id == doc_id).update({
            "status": "ready",
            "total_chunks": len(chunks),
            "page_count": page_count,
            "summary": summary_data.get("short_summary", ""),
            "key_points": json.dumps(summary_data.get("key_points", [])),
            "equipment_list": json.dumps(summary_data.get("equipment_list", []))
        })
        db.commit()
        return True
    except Exception as e:
        print(f"Processing error for doc {doc_id}: {e}")
        db.query(Document).filter(Document.id == doc_id).update({"status": "failed"})
        db.commit()
        return False

def generate_document_summary(text: str, doc_type: str) -> Dict:
    """Generate AI summary of document"""
    try:
        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here" or _genai_client is None:
            return {
                "short_summary": "Document processed successfully. AI summary requires valid Gemini API key.",
                "detailed_summary": "Connect your Gemini API key to enable AI-powered summaries.",
                "key_points": ["Document uploaded and indexed", "RAG pipeline active", "Ready for queries"],
                "equipment_list": [],
                "maintenance_schedule": []
            }
        
        prompt = f"""Analyze this industrial document and provide:
1. Short summary (2-3 sentences)
2. Key points (5 bullet points)
3. Equipment IDs mentioned (pump IDs, valve numbers, motor numbers)
4. Maintenance procedures found

Document excerpt:
{text}

Respond in JSON format:
{{
  "short_summary": "...",
  "key_points": ["...", "..."],
  "equipment_list": ["P-101", "V-202"],
  "maintenance_schedule": ["..."]
}}"""
        
        if _NEW_GENAI_SDK:
            resp = _genai_client.models.generate_content(model="gemini-2.0-flash", contents=prompt)
            response_text = resp.text
        else:
            model = _genai_old.GenerativeModel("gemini-2.0-flash")
            response = model.generate_content(prompt)
            response_text = response.text
        
        result = json.loads(response_text.strip().replace("```json", "").replace("```", ""))
        return result
    except Exception as e:
        print(f"Summary generation error: {e}")
        return {
            "short_summary": "Document processed and indexed for search.",
            "key_points": ["Document indexed successfully"],
            "equipment_list": [],
            "maintenance_schedule": []
        }


def search_documents(query: str, doc_ids: List[int], top_k: int = TOP_K_RESULTS, db: Session = None) -> List[Dict]:
    """Search across multiple document indices"""
    query_emb = get_query_embedding(query)
    if query_emb is None:
        return []
    
    query_vec = np.array([query_emb], dtype=np.float32)
    faiss.normalize_L2(query_vec)
    
    all_results = []
    
    for doc_id in doc_ids:
        # Load from memory or disk
        if doc_id not in _faiss_store:
            loaded = load_faiss_index(doc_id)
            if loaded:
                _faiss_store[doc_id] = {"index": loaded[0], "chunks": loaded[1]}
            else:
                continue
        
        store = _faiss_store[doc_id]
        index = store["index"]
        chunks = store["chunks"]
        
        if index.ntotal == 0:
            continue
        
        k = min(top_k, index.ntotal)
        scores, indices = index.search(query_vec, k)
        
        for score, idx in zip(scores[0], indices[0]):
            if idx >= 0 and idx < len(chunks):
                chunk = chunks[idx]
                if db:
                    doc = db.query(Document).filter(Document.id == doc_id).first()
                    doc_name = doc.original_filename if doc else f"Document {doc_id}"
                else:
                    doc_name = f"Document {doc_id}"
                
                all_results.append({
                    "doc_id": doc_id,
                    "doc_name": doc_name,
                    "chunk_text": chunk["text"],
                    "chunk_index": chunk.get("chunk_index", idx),
                    "score": float(score),
                    "page_estimate": chunk.get("chunk_index", 0) // 3 + 1
                })
    
    # Sort by score
    all_results.sort(key=lambda x: x["score"], reverse=True)
    return all_results[:top_k]

def generate_rag_answer(question: str, context_chunks: List[Dict], conversation_history: List = None) -> Dict:
    """Generate answer using RAG with Gemini"""
    start_time = time.time()
    
    # Build context
    context = ""
    sources = []
    for i, chunk in enumerate(context_chunks[:5]):
        context += f"\n[Source {i+1}: {chunk['doc_name']}, Page ~{chunk['page_estimate']}]\n{chunk['chunk_text']}\n"
        sources.append({
            "doc_id": chunk["doc_id"],
            "doc_name": chunk["doc_name"],
            "page": chunk["page_estimate"],
            "relevance_score": round(chunk["score"] * 100, 1),
            "excerpt": chunk["chunk_text"][:200] + "..."
        })
    
    avg_score = np.mean([c["score"] for c in context_chunks[:5]]) if context_chunks else 0
    confidence = min(round(float(avg_score) * 100, 1), 98.0)
    
    try:
        if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here" or _genai_client is None:
            answer = f"""**Demo Mode** (Add Gemini API key to .env for full AI responses)

Based on the retrieved context for: "{question}"

Found {len(context_chunks)} relevant chunks from {len(set(c['doc_id'] for c in context_chunks))} document(s).

**Key Information Found:**
{context[:500] if context else "No relevant content found in uploaded documents."}

To get full AI-powered answers, add your Gemini API key to the .env file."""
            follow_ups = [
                "What are the maintenance intervals?",
                "What safety precautions are mentioned?",
                "Which equipment is referenced in this document?"
            ]
        else:
            history_text = ""
            if conversation_history:
                for msg in conversation_history[-4:]:
                    history_text += f"{msg['role'].upper()}: {msg['content']}\n"
            
            prompt = f"""You are an expert industrial knowledge assistant. Answer the question based ONLY on the provided context from industrial documents.

CONVERSATION HISTORY:
{history_text}

CONTEXT FROM DOCUMENTS:
{context}

QUESTION: {question}

Instructions:
- Answer accurately based on the context
- If information is not in context, say so clearly  
- Include specific technical details, procedures, and specifications
- Reference source documents when relevant
- Be concise but comprehensive
- Format with markdown for clarity

Provide your answer followed by 3 suggested follow-up questions in JSON:
{{
  "answer": "Your detailed answer here",
  "follow_up_questions": ["Question 1?", "Question 2?", "Question 3?"]
}}"""
            
            if _NEW_GENAI_SDK:
                resp = _genai_client.models.generate_content(model="gemini-2.0-flash", contents=prompt)
                response_text = resp.text
            else:
                model = _genai_old.GenerativeModel("gemini-2.0-flash")
                response = model.generate_content(prompt)
                response_text = response.text
            
            result_text = response_text.strip().replace("```json", "").replace("```", "")
            result = json.loads(result_text)
            answer = result.get("answer", response_text)
            follow_ups = result.get("follow_up_questions", [])
    
    except Exception as e:
        print(f"Answer generation error: {e}")
        answer = f"I found relevant information in your documents but encountered an error generating the response. Please check your Gemini API key. Context preview: {context[:300]}..."
        follow_ups = ["Can you rephrase the question?", "What specific aspect interests you?"]
    
    elapsed_ms = int((time.time() - start_time) * 1000)
    
    return {
        "answer": answer,
        "sources": sources,
        "confidence_score": confidence,
        "response_time_ms": elapsed_ms,
        "follow_up_questions": follow_ups
    }


def extract_equipment_ids(text: str) -> List[str]:
    """Extract equipment IDs from text"""
    patterns = [
        r'\b[A-Z]{1,3}-\d{3,4}\b',  # P-101, V-202, M-301
        r'\b[A-Z]{2,4}\d{3,4}\b',    # PMP001, VLV202
        r'\bPump\s+[A-Z0-9-]+\b',
        r'\bValve\s+[A-Z0-9-]+\b',
        r'\bMotor\s+[A-Z0-9-]+\b',
    ]
    equipment = set()
    for pattern in patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        equipment.update(matches)
    return list(equipment)[:20]
