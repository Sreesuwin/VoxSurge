from pydantic import BaseModel
from typing import List, Optional

class TestResult(BaseModel):
    name: str
    value: str
    normal_range: Optional[str] = "Not provided"
    flag: Optional[str] = "Unspecified"

class StructuredReport(BaseModel):
    report_type: str
    study: Optional[str] = ""
    tests: List[TestResult] = []
    findings: List[str] = []
    impressions: List[str] = []
    summary: Optional[str] = None

class AnalysisResponse(BaseModel):
    structured_data: StructuredReport
    patient_explanation: str
    clinician_summary: str

class QueryRequest(BaseModel):
    question: str
    patient_id: Optional[str] = None
    history: Optional[List[str]] = []
