import json
import logging
import requests
from typing import Dict, List
from langchain_core.documents import Document
from langchain_chroma import Chroma
from langchain_community.embeddings import OllamaEmbeddings

from prompts import (
    get_extractor_prompt, 
    get_patient_explainer_prompt, 
    get_clinician_summary_prompt,
    get_rag_prompt
)
from models import StructuredReport, AnalysisResponse

# Setup Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

OLLAMA_API_URL = "http://localhost:11434/api/generate"

class SurgicalAssistantEngine:
    def __init__(self, model_name="mistral", embedding_model="nomic-embed-text", chroma_path="./chroma_db_v2"):
        self.model_name = model_name
        try:
            self.embeddings = OllamaEmbeddings(model=embedding_model)
            self.vector_store = Chroma(
                collection_name="surgical_reports",
                embedding_function=self.embeddings,
                persist_directory=chroma_path
            )
            self.retriever = self.vector_store.as_retriever(search_kwargs={"k": 3})
        except Exception as e:
            logger.warning(f"Vector store unavailable (RAG disabled): {e}")
            self.embeddings = None
            self.vector_store = None
            self.retriever = None

    def _call_ollama(self, prompt: str) -> str:
        """Call Ollama API directly using the generate endpoint"""
        try:
            response = requests.post(
                OLLAMA_API_URL,
                json={
                    "model": self.model_name,
                    "prompt": prompt,
                    "stream": False,
                    "options": {
                        "temperature": 0
                    }
                },
                timeout=120
            )
            
            if response.status_code == 200:
                result = response.json()
                return result.get("response", "")
            else:
                logger.error(f"Ollama API error: {response.status_code} - {response.text}")
                raise Exception(f"Ollama API returned status {response.status_code}")
                
        except requests.exceptions.RequestException as e:
            logger.error(f"Failed to connect to Ollama: {e}")
            raise Exception(f"Could not connect to Ollama. Make sure Ollama is running: {e}")

    async def analyze_report(self, report_text: str) -> AnalysisResponse:
        """
        1. Extract Facts (Structuring)
        2. Generate Patient Explanation
        3. Generate Clinician Summary
        4. Index the result for RAG
        """
        
        # Step 1: Extract Structured Data
        logger.info("Extracting structured data...")
        extraction_prompt = get_extractor_prompt(report_text)
        extraction_response = self._call_ollama(extraction_prompt)
        
        try:
            # Clean strict JSON
            json_str = extraction_response.strip()
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0].strip()
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0].strip()
                
            data = json.loads(json_str)
            structured_data = StructuredReport(**data)
            data_dict = structured_data.model_dump() # validated dict
        except Exception as e:
            logger.error(f"JSON Parsing failed: {e}. Raw: {extraction_response}")
            # Fallback for parsing error
            data_dict = {
                "report_type": "unknown",
                "tests": [],
                "impressions": ["Error parsing report structure"]
            }
            structured_data = StructuredReport(**data_dict)

        # Step 2: Generate Views
        logger.info("Generating views...")
        patient_prompt = get_patient_explainer_prompt(data_dict)
        patient_res = self._call_ollama(patient_prompt)
        
        clinician_prompt = get_clinician_summary_prompt(data_dict)
        clinician_res = self._call_ollama(clinician_prompt)
        
        # Step 3: Index for RAG
        # We index the Summary and the Original Report pieces
        # Creating a rich document
        summary_text = f"""
        CLINICIAN SUMMARY:
        {clinician_res}
        
        STRUCTURED DATA:
        {json.dumps(data_dict, indent=2)}
        
        ORIGINAL REPORT snippet:
        {report_text[:1000]}...
        """
        
        doc = Document(
            page_content=summary_text,
            metadata={"source": "report_analysis", "report_type": structured_data.report_type}
        )

        if self.vector_store is not None:
            try:
                self.vector_store.add_documents([doc])
            except Exception as e:
                logger.warning(f"RAG indexing skipped (embedding unavailable): {e}")

        return AnalysisResponse(
            structured_data=structured_data,
            patient_explanation=patient_res,
            clinician_summary=clinician_res
        )

    async def query_rag(self, question: str, patient_context: str = "") -> str:
        """
        Query the RAG system based on indexed reports.
        patient_context: pre-built string of patient flags/allergies/diseases to inject.
        """
        if self.retriever is None:
            return "RAG is unavailable: embedding model not loaded. Please run `ollama pull nomic-embed-text` and restart the server."

        # Retrieve context from vector store
        docs = self.retriever.invoke(question)
        context_text = "\n\n".join([d.page_content for d in docs])

        # Prepend patient safety context if available
        if patient_context:
            context_text = f"PATIENT SAFETY PROFILE:\n{patient_context}\n\n---\nANALYSED REPORT CONTEXT:\n{context_text}"

        # Generate Answer
        rag_prompt_text = get_rag_prompt(context_text, question)
        response = self._call_ollama(rag_prompt_text)
        return response

# Global instance
engine = SurgicalAssistantEngine()
