import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, Column, Integer, String, Boolean, Text, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is not set. Check your .env file.")

# Configure engine based on database type
connect_args = {}
if DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(255), unique=True, index=True)
    hashed_password = Column(String(255))
    voiceprint = Column(Text, nullable=True)  # Stores JSON serialized voice embedding vector
    is_active = Column(Boolean, default=True)

class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String(50), unique=True, index=True)   # e.g. "PAT-001"
    name = Column(String(255))
    gender = Column(String(20))
    age = Column(Integer)
    blood_type = Column(String(10))
    allergies = Column(Text, nullable=True)          # JSON array string
    chronic_diseases = Column(Text, nullable=True)   # JSON array string
    current_medications = Column(Text, nullable=True) # JSON array string
    previous_reports = Column(Text, nullable=True)   # JSON array {date, summary}
    flags = Column(Text, nullable=True)              # JSON array of warning strings


class AnalysisHistory(Base):
    __tablename__ = "analysis_history"

    id = Column(Integer, primary_key=True, index=True)
    doctor_username = Column(String(255), index=True)
    patient_id = Column(String(50), nullable=True)
    patient_name = Column(String(255), nullable=True)
    report_filename = Column(String(255), nullable=True)
    structured_data = Column(Text)     # JSON
    clinician_summary = Column(Text)
    patient_explanation = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


# Create the database tables
def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
