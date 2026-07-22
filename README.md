# 🏭 Industrial Knowledge Intelligence Platform

> AI-powered document intelligence for engineers and technicians — powered by RAG, Gemini 2.0 Flash, and FAISS semantic search.

---

## 📋 Overview

The **Industrial Knowledge Intelligence Platform** enables engineers and technicians to:

- Upload industrial documents (PDFs, DOCX, TXT)
- Ask natural language questions and get AI-generated answers with citations
- Semantically search across thousands of technical documents
- Get equipment-specific maintenance recommendations
- Preserve and access organizational knowledge instantly

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Gemini API Key (optional for demo mode)

### 1. Clone & Setup

```bash
cd industrial-knowledge-platform
cp .env .env.local   # Edit with your Gemini API key
```

### 2. Install Backend Dependencies

```bash
pip install -r requirements.txt
```

### 3. Install Frontend Dependencies

```bash
cd client && npm install && cd ..
```

### 4. Start Backend

```bash
python3 start.py
# API: http://localhost:8000
# Docs: http://localhost:8000/docs
```

### 5. Start Frontend (separate terminal)

```bash
cd client && npm run dev
# App: http://localhost:5173
```

---

## 🔑 Default Login Credentials

| Username   | Password   | Role          |
|------------|------------|---------------|
| `admin`    | `admin123` | Administrator |
| `engineer` | `eng123`   | Engineer      |

---

## 🤖 Gemini API Setup

1. Get your API key from [Google AI Studio](https://aistudio.google.com)
2. Open `.env` and set:
   ```
   GEMINI_API_KEY=your_actual_key_here
   ```
3. Restart the backend

Without a key, the platform runs in **Demo Mode** — all RAG pipeline features work (upload, chunking, FAISS indexing, semantic search) but AI responses use mock text.

---

## 🏗️ Architecture

```
User Question
     │
     ▼
Query Embedding (Gemini text-embedding-004)
     │
     ▼
FAISS Semantic Search (cosine similarity)
     │
     ▼
Top-K Relevant Chunks Retrieved
     │
     ▼
Context + Question → Gemini 2.0 Flash
     │
     ▼
Answer + Citations + Confidence Score
     │
     ▼
Follow-up Questions Suggested
```

---

## 📁 Project Structure

```
industrial-knowledge-platform/
│
├── client/                      # React frontend
│   └── src/
│       ├── pages/
│       │   ├── Login.jsx        # Authentication
│       │   ├── Dashboard.jsx    # Overview & analytics
│       │   ├── Upload.jsx       # Document upload (drag & drop)
│       │   ├── Documents.jsx    # Document library
│       │   ├── Chat.jsx         # AI chat interface
│       │   ├── SmartSearch.jsx  # Semantic search
│       │   ├── Equipment.jsx    # Equipment knowledge base
│       │   ├── Analytics.jsx    # Usage analytics
│       │   └── Admin.jsx        # Admin panel
│       ├── components/
│       │   ├── Sidebar.jsx      # Navigation
│       │   └── Layout.jsx       # Page layout
│       ├── hooks/useAuth.jsx    # Auth context
│       └── services/api.js      # API client
│
├── server/                      # FastAPI backend
│   ├── main.py                  # API routes & endpoints
│   ├── database/
│   │   ├── models.py            # SQLAlchemy models
│   │   └── connection.py        # DB setup
│   ├── services/
│   │   ├── rag_service.py       # RAG pipeline + FAISS
│   │   └── auth_service.py      # JWT authentication
│   ├── uploads/                 # Uploaded documents
│   └── embeddings/              # FAISS indices per document
│
├── start.py                     # Startup script
├── requirements.txt
├── .env                         # Configuration
└── README.md
```

---

## ⚡ Features

### ✅ Core Features
- **JWT Authentication** — Register, login, logout with role-based access
- **Document Upload** — PDF, DOCX, TXT with drag & drop (up to 50MB)
- **Auto Processing** — Text extraction → cleaning → chunking → embeddings → FAISS
- **AI Chat** — Natural language Q&A with document citations
- **RAG Pipeline** — FAISS semantic search + Gemini generation
- **Smart Search** — Equipment ID, keyword, and semantic search
- **Equipment Registry** — Equipment database with AI maintenance recommendations
- **Document Summaries** — AI-generated summaries, key points, equipment lists
- **Analytics Dashboard** — Query stats, response times, confidence scores
- **Admin Panel** — User and document management

### 🤖 AI Features
- Confidence score per response
- Document citation with page numbers
- Suggested follow-up questions
- Conversation history aware
- Multi-document search
- Equipment-specific AI recommendations

---

## 🛠️ Technology Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 19, Vite, Tailwind CSS        |
| Charts      | Recharts                            |
| Backend     | FastAPI (Python)                    |
| AI Model    | Gemini 2.0 Flash                    |
| Embeddings  | Gemini text-embedding-004 (768-dim) |
| Vector DB   | FAISS (IndexFlatIP, cosine sim)     |
| PDF Parse   | PyMuPDF (fitz)                      |
| Database    | SQLite + SQLAlchemy                 |
| Auth        | JWT (python-jose + bcrypt)          |

---

## 🔌 API Endpoints

```
POST /api/auth/login          Login
POST /api/auth/register       Register
GET  /api/auth/me             Current user

GET  /api/dashboard           Dashboard stats
GET  /api/documents           List documents
POST /api/documents/upload    Upload document
GET  /api/documents/{id}      Document details
DELETE /api/documents/{id}    Delete document
GET  /api/documents/{id}/summary  AI summary

POST /api/chat                AI chat query
POST /api/conversations       Create conversation
GET  /api/conversations       List conversations

POST /api/search              Semantic search
GET  /api/equipment           Equipment list
GET  /api/equipment/{id}      Equipment details + AI recs
GET  /api/analytics           Platform analytics
GET  /api/admin/users         Admin: user list
GET  /api/health              Health check
```

Full interactive API docs: `http://localhost:8000/docs`

---

## 📊 RAG Pipeline Details

1. **Upload** — File stored in `server/uploads/`
2. **Extract** — PyMuPDF for PDF, python-docx for DOCX, UTF-8 for TXT
3. **Clean** — Remove noise, normalize whitespace, fix encoding
4. **Chunk** — Paragraph-aware sliding window (1000 chars, 200 overlap)
5. **Embed** — Gemini `text-embedding-004` → 768-dimensional vectors
6. **Index** — FAISS `IndexFlatIP` with L2 normalization (cosine similarity)
7. **Persist** — Index saved to `server/embeddings/{doc_id}/`
8. **Query** — User question → embedding → FAISS top-K → Gemini generation

---

## 📝 Example Queries

```
What is Pump P-101?
What is the maintenance interval for centrifugal pumps?
Explain the Lockout Tagout procedure.
Show all safety precautions for valve maintenance.
Which document mentions vibration analysis?
What causes bearing failure?
Summarize the maintenance manual.
What are the startup procedures?
Which equipment requires quarterly maintenance?
Explain the difference between SOPs for P-101 and P-102.
```

---

## 🔧 Configuration (.env)

```env
GEMINI_API_KEY=your_key_here          # Gemini API key
SECRET_KEY=your-secret-key            # JWT signing key
ALGORITHM=HS256                       # JWT algorithm
ACCESS_TOKEN_EXPIRE_MINUTES=1440      # Token expiry (24h)
DATABASE_URL=sqlite:///./industrial_knowledge.db
UPLOAD_DIR=./server/uploads
EMBEDDINGS_DIR=./server/embeddings
MAX_UPLOAD_SIZE_MB=50
CHUNK_SIZE=1000                       # Characters per chunk
CHUNK_OVERLAP=200                     # Overlap between chunks
TOP_K_RESULTS=5                       # FAISS results to retrieve
```
