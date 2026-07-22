#!/usr/bin/env python3
"""
Industrial Knowledge Intelligence Platform - Startup Script
Serves the FastAPI backend (with static frontend files)
"""
import os
import sys
import subprocess
from pathlib import Path

# Set working directory
BASE_DIR = Path(__file__).parent
os.chdir(BASE_DIR)

# Ensure upload and embedding dirs exist
os.makedirs("server/uploads", exist_ok=True)
os.makedirs("server/embeddings", exist_ok=True)

print("=" * 60)
print("  Industrial Knowledge Intelligence Platform v1.0")
print("=" * 60)
print()
print("  Backend API  : http://localhost:8000")
print("  API Docs     : http://localhost:8000/docs")
print("  Frontend     : http://localhost:5173 (npm run dev)")
print()
print("  Default Users:")
print("    admin    / admin123  (Administrator)")
print("    engineer / eng123    (Lead Engineer)")
print()
print("  Add your Gemini API key to .env to enable full AI.")
print("=" * 60)
print()

# Start FastAPI
cmd = [
    sys.executable, "-m", "uvicorn",
    "server.main:app",
    "--host", "0.0.0.0",
    "--port", "8000",
    "--reload",
    "--reload-dir", "server"
]

subprocess.run(cmd)
