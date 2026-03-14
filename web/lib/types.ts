export interface TestResult {
    name: string;
    value: string;
    normal_range: string;
    flag: string;
}

export interface StructuredReport {
    report_type: string;
    study: string;
    tests: TestResult[];
    findings: string[];
    impressions: string[];
}

export interface AnalysisData {
    structured_data: StructuredReport;
    patient_explanation: string;
    clinician_summary: string;
}

export interface PreviousReport {
    date: string;
    summary: string;
}

export interface Patient {
    id: number;
    patient_id: string;
    name: string;
    gender: string;
    age: number;
    blood_type: string;
    allergies: string[];
    chronic_diseases: string[];
    current_medications: string[];
    previous_reports: PreviousReport[];
    flags: string[];
}

export interface AnalysisHistoryEntry {
    id: number;
    patient_id: string | null;
    patient_name: string | null;
    report_filename: string | null;
    structured_data: StructuredReport;
    clinician_summary: string;
    patient_explanation: string;
    created_at: string;
}
