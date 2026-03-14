import json

def get_extractor_prompt(report_text: str) -> str:
    return f"""
You are a medical report information extractor.

Task:
- Determine if the report is a LAB REPORT or IMAGING REPORT.
- Extract ONLY information explicitly present in the report.
- DO NOT guess or add diagnoses.

If LAB REPORT:
- Extract test name, value, normal range, and flag (Low/Normal/High/Critical).

If IMAGING REPORT:
- Extract study type.
- Extract key findings.
- Extract impression.

Return STRICT JSON in the following format:

{{
  "report_type": "lab or imaging",
  "study": "",
  "tests": [
      {{"name": "...", "value": "...", "normal_range": "...", "flag": "..."}}
  ],
  "findings": [],
  "impressions": []
}}

REPORT:
{report_text}
"""

def get_patient_explainer_prompt(data: dict) -> str:
    return f"""
You are a medical report explainer for patients.

RULES (MANDATORY):
- Use simple, reassuring language.
- Do NOT diagnose.
- Do NOT recommend treatments or medications.
- Do NOT add new medical facts.
- Use phrases like "may", "can be associated with".
- Only explain what is present in the structured data.

STRUCTURED MEDICAL FACTS (JSON):
{json.dumps(data, indent=2)}

TASK:
Explain this report in simple terms for a patient.
Then suggest 2–3 questions they can ask their doctor.

End with:
"⚠️ Disclaimer: This is not a medical diagnosis."
"""

def get_clinician_summary_prompt(data: dict) -> str:
    return f"""
You are assisting a clinician by summarizing a medical report.

RULES (MANDATORY):
- Be concise and factual.
- Do NOT diagnose.
- Do NOT recommend treatments.
- Do NOT invent values.
- Highlight abnormal or notable findings.
- Use bullet points.

STRUCTURED MEDICAL FACTS (JSON):
{json.dumps(data, indent=2)}

TASK:
Provide a concise clinical summary.
Then suggest non-prescriptive next steps.

End with:
"⚠️ Disclaimer: Not a medical diagnosis."
"""

def get_rag_prompt(context: str, question: str) -> str:
    return f"""
You are a helpful surgical assistant. Use the following pieces of retrieved context to answer the doctor's question.
If the answer is not in the context, say that you don't know. Do not hallucinate medical data.

Context:
{context}

Question: {question}

Answer:
"""
