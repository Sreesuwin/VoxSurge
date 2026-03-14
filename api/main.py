from fastapi import FastAPI, UploadFile, File, HTTPException, Form, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from pypdf import PdfReader
import io
from typing import List, Optional

from engine import engine, AnalysisResponse
from models import QueryRequest
from pdf_generator import generate_pdf_report
from database import init_db, get_db, User, Patient, AnalysisHistory
from auth import get_password_hash, verify_password, create_access_token, get_current_user
from voice_auth import voice_auth
from seed_patients import seed as seed_patients
import os
import json
import uuid
import subprocess
import auth

import uvicorn


def convert_to_wav(input_path: str) -> str:
    """Convert any audio file to 16kHz mono WAV using ffmpeg."""
    wav_path = input_path.rsplit(".", 1)[0] + "_converted.wav"
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-i", input_path, "-ar", "16000", "-ac", "1", wav_path],
            capture_output=True, check=True
        )
        return wav_path
    except subprocess.CalledProcessError as e:
        raise Exception(f"Audio conversion failed: {e.stderr.decode()}")


def build_patient_context(patient: Patient) -> str:
    """Build a safety context string from a patient's flagged data for RAG injection."""
    lines = [
        f"Patient: {patient.name} | ID: {patient.patient_id} | Age: {patient.age} | Gender: {patient.gender} | Blood Type: {patient.blood_type}",
    ]
    allergies = json.loads(patient.allergies or "[]")
    diseases = json.loads(patient.chronic_diseases or "[]")
    meds = json.loads(patient.current_medications or "[]")
    flags = json.loads(patient.flags or "[]")

    if allergies:
        lines.append(f"Known Allergies: {', '.join(allergies)}")
    if diseases:
        lines.append(f"Chronic Conditions: {', '.join(diseases)}")
    if meds:
        lines.append(f"Current Medications: {', '.join(meds)}")
    if flags:
        lines.append("\nCRITICAL SAFETY FLAGS:")
        for f in flags:
            lines.append(f"  ⚠ {f}")

    return "\n".join(lines)


app = FastAPI(title="Surgical Assistant API")

# Initialize DB and seed patients on startup
init_db()
seed_patients()

# CORS for Frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    return {"status": "ok", "model": engine.model_name}


# ─── Auth ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str
    password: str


@app.post("/register")
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    hashed_password = get_password_hash(user.password)
    new_user = User(username=user.username, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User created successfully"}


@app.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if user.voiceprint is not None:
        return {
            "access_token": None,
            "token_type": None,
            "voice_enrolled": True,
            "message": "Voice verification required"
        }
    else:
        access_token = create_access_token(data={"sub": user.username})
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "voice_enrolled": False
        }


# ─── Voice Auth ───────────────────────────────────────────────────────────────

@app.post("/enroll-voice")
async def enroll_voice(
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == current_user).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    temp_path = f"./temp_audio/{current_user}_{uuid.uuid4().hex}.webm"
    wav_path = None
    with open(temp_path, "wb") as f:
        f.write(await file.read())
    try:
        wav_path = convert_to_wav(temp_path)
        vector = voice_auth.extract_voiceprint(wav_path)
        user.voiceprint = json.dumps(vector)
        db.commit()
        return {"message": "Voiceprint enrolled successfully!"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        if wav_path and os.path.exists(wav_path):
            os.remove(wav_path)


@app.post("/verify-voice")
async def verify_voice(
    username: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.username == username).first()
    if not user or not user.voiceprint:
        raise HTTPException(status_code=404, detail="User or Voiceprint not found.")

    temp_path = f"./temp_audio/verify_{uuid.uuid4().hex}.webm"
    wav_path = None
    with open(temp_path, "wb") as f:
        f.write(await file.read())
    try:
        wav_path = convert_to_wav(temp_path)
        new_vector = voice_auth.extract_voiceprint(wav_path)
        db_vector = json.loads(user.voiceprint)
        is_match = voice_auth.compare_voiceprints(db_vector, new_vector, threshold=0.25)
        if is_match:
            access_token = create_access_token(data={"sub": user.username})
            return {"access_token": access_token, "token_type": "bearer"}
        else:
            raise HTTPException(status_code=401, detail="Voice verification failed. Unauthorized.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        if wav_path and os.path.exists(wav_path):
            os.remove(wav_path)


# ─── Patients ─────────────────────────────────────────────────────────────────

@app.get("/patients")
def list_patients(search: Optional[str] = None, db: Session = Depends(get_db)):
    """List all patients, optionally filtered by name or patient_id."""
    q = db.query(Patient)
    if search:
        q = q.filter(
            Patient.name.ilike(f"%{search}%") | Patient.patient_id.ilike(f"%{search}%")
        )
    patients = q.order_by(Patient.name).all()
    return [_serialize_patient(p) for p in patients]


@app.get("/patients/{patient_id}")
def get_patient(patient_id: str, db: Session = Depends(get_db)):
    """Get a single patient by patient_id (e.g. PAT-001)."""
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
    return _serialize_patient(patient)


def _serialize_patient(p: Patient) -> dict:
    return {
        "id": p.id,
        "patient_id": p.patient_id,
        "name": p.name,
        "gender": p.gender,
        "age": p.age,
        "blood_type": p.blood_type,
        "allergies": json.loads(p.allergies or "[]"),
        "chronic_diseases": json.loads(p.chronic_diseases or "[]"),
        "current_medications": json.loads(p.current_medications or "[]"),
        "previous_reports": json.loads(p.previous_reports or "[]"),
        "flags": json.loads(p.flags or "[]"),
    }


# ─── Analysis ─────────────────────────────────────────────────────────────────

@app.post("/analyze", response_model=AnalysisResponse)
async def analyze_report(
    file: UploadFile = File(None),
    text: str = Form(None),
    patient_id: Optional[str] = Form(None),
    current_user: Optional[str] = Depends(auth.get_current_user_optional),
    db: Session = Depends(get_db)
):
    if not file and not text:
        raise HTTPException(status_code=400, detail="Either file or text must be provided")

    content = ""
    filename = None
    if file:
        filename = file.filename
        if file.filename.endswith(".pdf"):
            try:
                contents = await file.read()
                reader = PdfReader(io.BytesIO(contents))
                for page in reader.pages:
                    content += page.extract_text() + "\n"
            except Exception as e:
                raise HTTPException(status_code=500, detail=f"Failed to parse PDF: {str(e)}")
        else:
            content = (await file.read()).decode("utf-8")
    else:
        content = text

    if not content.strip():
        raise HTTPException(status_code=400, detail="Empty content")

    try:
        result = await engine.analyze_report(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    # Save to history
    if current_user:
        patient = db.query(Patient).filter(Patient.patient_id == patient_id).first() if patient_id else None
        history_entry = AnalysisHistory(
            doctor_username=current_user,
            patient_id=patient_id,
            patient_name=patient.name if patient else None,
            report_filename=filename,
            structured_data=json.dumps(result.structured_data.model_dump()),
            clinician_summary=result.clinician_summary,
            patient_explanation=result.patient_explanation,
        )
        db.add(history_entry)
        db.commit()

    return result


# ─── Analysis History ─────────────────────────────────────────────────────────

@app.get("/analysis-history")
def get_analysis_history(
    current_user: str = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get the current doctor's analysis history (most recent first)."""
    records = (
        db.query(AnalysisHistory)
        .filter(AnalysisHistory.doctor_username == current_user)
        .order_by(AnalysisHistory.created_at.desc())
        .limit(50)
        .all()
    )
    return [
        {
            "id": r.id,
            "patient_id": r.patient_id,
            "patient_name": r.patient_name,
            "report_filename": r.report_filename,
            "structured_data": json.loads(r.structured_data),
            "clinician_summary": r.clinician_summary,
            "patient_explanation": r.patient_explanation,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in records
    ]


# ─── Chat / RAG ───────────────────────────────────────────────────────────────

@app.post("/chat")
async def chat_rag(request: QueryRequest, db: Session = Depends(get_db)):
    patient_context = ""
    if request.patient_id:
        patient = db.query(Patient).filter(Patient.patient_id == request.patient_id).first()
        if patient:
            patient_context = build_patient_context(patient)

    try:
        answer = await engine.query_rag(request.question, patient_context=patient_context)
        return {"response": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ─── PDF Download ─────────────────────────────────────────────────────────────

@app.post("/download-report")
async def download_report(data: AnalysisResponse):
    try:
        pdf_buffer = generate_pdf_report(data)
        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=VoxSurg_Report.pdf"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
