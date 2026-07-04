"""
FastAPI backend for the Face Recognition Attendance System.

Endpoints:
  POST /students/register   -- register a new student (upload face image + roll_no + name)
  GET  /students             -- list all registered students
  DELETE /students/{id}       -- remove a student
  POST /attendance/mark       -- upload a frame, detect + match face, mark attendance
  GET  /attendance/today      -- today's attendance list
  GET  /attendance/history    -- filterable attendance history
  GET  /health                -- health check
"""
import io
import numpy as np
import cv2
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import os

import database as db
from face_engine import FaceEngine

app = FastAPI(title="Face Attendance API")

# Set ALLOWED_ORIGIN env var to your deployed frontend URL in production
# (e.g. https://your-app.vercel.app). Defaults to "*" for local development.
allowed_origin = os.environ.get("ALLOWED_ORIGIN", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[allowed_origin] if allowed_origin != "*" else ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

db.init_db()

# Lazy-load the engine so the API can boot even before the model is downloaded
_engine = None


def get_engine():
    global _engine
    if _engine is None:
        _engine = FaceEngine()
    return _engine


def read_image_from_upload(file_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(file_bytes, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode image")
    return img


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/students/register")
async def register_student(
    roll_no: str = Form(...),
    name: str = Form(...),
    file: UploadFile = File(...),
):
    engine = get_engine()
    image_bytes = await file.read()
    img = read_image_from_upload(image_bytes)

    faces = engine.get_faces(img)
    if len(faces) == 0:
        raise HTTPException(status_code=400, detail="No face detected in image. Try a clearer, front-facing photo.")
    if len(faces) > 1:
        raise HTTPException(status_code=400, detail="Multiple faces detected. Please upload a photo with only one face.")

    embedding = faces[0]["embedding"]

    try:
        student_id = db.add_student(roll_no, name, embedding)
    except Exception as e:
        if "UNIQUE" in str(e):
            raise HTTPException(status_code=400, detail=f"Roll number '{roll_no}' already registered.")
        raise HTTPException(status_code=500, detail=str(e))

    return {"message": "Student registered successfully", "student_id": student_id, "roll_no": roll_no, "name": name}


@app.get("/students")
def list_students():
    rows = db.get_all_students()
    return [{"id": r["id"], "roll_no": r["roll_no"], "name": r["name"]} for r in rows]


@app.delete("/students/{student_id}")
def remove_student(student_id: int):
    db.delete_student(student_id)
    return {"message": "Student deleted"}


@app.post("/attendance/mark")
async def mark_attendance(file: UploadFile = File(...)):
    engine = get_engine()
    image_bytes = await file.read()
    img = read_image_from_upload(image_bytes)

    known_embeddings = db.get_known_embeddings()
    if not known_embeddings:
        raise HTTPException(status_code=400, detail="No students registered yet.")

    faces = engine.get_faces(img)
    if len(faces) == 0:
        return {"recognized": [], "message": "No face detected"}

    results = []
    for face in faces:
        student_id, score = engine.match(face["embedding"], known_embeddings, threshold=0.45)
        if student_id is None:
            results.append({"status": "unknown", "score": round(score, 3), "bbox": face["bbox"]})
            continue

        # look up student details
        student_row = next((s for s in db.get_all_students() if s["id"] == student_id), None)
        newly_marked = db.mark_attendance(student_id)
        results.append({
            "status": "marked" if newly_marked else "already_marked_today",
            "student_id": student_id,
            "roll_no": student_row["roll_no"],
            "name": student_row["name"],
            "score": round(score, 3),
            "bbox": face["bbox"],
        })

    return {"recognized": results}


@app.get("/attendance/today")
def attendance_today():
    return db.get_attendance_by_date()


@app.get("/attendance/history")
def attendance_history(student_id: int = None, start_date: str = None, end_date: str = None):
    return db.get_attendance_history(student_id, start_date, end_date)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
