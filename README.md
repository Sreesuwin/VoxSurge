# VoxSurg - AI Surgical Intelligence

A cutting-edge AI-powered decision support system designed for surgical doctors, featuring intelligent report summarization, real-time dashboards, and voice-enabled RAG (Retrieval-Augmented Generation) querying.

## 🎯 Project Overview

This system provides presurgical decision support by:
1. **Summarizing patient lab/imaging reports** - Extracting structured data and generating both patient-friendly and clinician-focused summaries
2. **Real-Time Dashboards** - Visualizing test results with interactive charts
3. **Voice-enabled RAG querying** - Allowing doctors to ask questions about patient data via voice or text
4. **Instant PDF Reports** - Downloadable summaries for patient records

## 🏗️ Architecture

### Tech Stack (100% Free & Open Source)

#### Backend
- **FastAPI** - High-performance Python web framework
- **Ollama** - Local LLM inference (Mistral/Llama3)
- **LangChain** - AI orchestration framework
- **ChromaDB** - Vector database for RAG
- **Pydantic** - Data validation

#### Frontend
- **Next.js 16** - React framework with server-side rendering
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Modern, responsive UI design
- **Lucide Icons** - Beautiful icon library
- **Web Speech API** - Browser-native voice recognition

### System Flow

```
┌─────────────────┐
│  Upload Report  │
│  (PDF/Text)     │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────┐
│  Extraction Agent (LLM)     │
│  - Parse structure          │
│  - Extract test results     │
│  - Identify abnormalities   │
└────────┬────────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  Dual Explanation Agent     │
│  - Patient view (simple)    │
│  - Clinician view (clinical)│
└────────┬────────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  Vector Store (ChromaDB)    │
│  - Index summaries          │
│  - Enable semantic search   │
└────────┬────────────────────┘
         │
         ▼
┌─────────────────────────────┐
│  RAG Query Interface        │
│  - Voice/Text input         │
│  - Context-aware answers    │
└─────────────────────────────┘
```

## 🚀 Setup Instructions

### Prerequisites

1. **Python 3.10+** installed
2. **Node.js 18+** and npm installed
3. **Ollama** installed and running

### Step 1: Install Ollama

Download from: https://ollama.com

Pull the Mistral model:
```bash
ollama pull mistral
```

Verify it's running:
```bash
ollama list
```

### Step 2: Backend Setup

```bash
cd api

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
.\venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start the backend server
python main.py
```

The API will be available at: `http://localhost:8000`

### Step 3: Frontend Setup

```bash
cd web

# Install dependencies
npm install

# Start development server
npm run dev
```

The web app will be available at: `http://localhost:3000`

## 📖 Usage Guide

### 1. Upload a Report

- **Drag & drop** a PDF or TXT file containing lab/imaging reports
- **OR** paste the report text directly into the text area
- Click **"Analyze Report"**

### 2. View Analysis

The system provides three views:

**Summary Tab** - Clinician-focused summary with:
- Key findings highlighted
- Abnormal values flagged
- Clinical context

**Details Tab** - Structured data table showing:
- Test names
- Values
- Reference ranges
- Flags (High/Low/Critical)

**Patient Tab** - Patient-friendly explanation:
- Simple language
- Reassuring tone
- Suggested questions for doctor

### 3. Voice Assistant

Once a report is analyzed:
- Click the **microphone icon** to ask questions via voice
- **OR** type questions in the chat box
- The assistant will:
  - Search the indexed report data
  - Provide contextual answers
  - Speak responses aloud (toggle with speaker icon)

### Example Questions:
- "What are the abnormal values?"
- "Is the WBC count concerning?"
- "What should I monitor before surgery?"
- "Are there any contraindications?"

## 🔒 Safety Features

- **No diagnosis generation** - System explains data, doesn't diagnose
- **No treatment recommendations** - Avoids prescriptive advice
- **Explicit disclaimers** - Clear warnings on all outputs
- **Deterministic citations** - No hallucinated sources
- **Local processing** - All data stays on your machine

## 📁 Project Structure

```
SurgicalAssistant/
├── api/                      # Backend (FastAPI)
│   ├── main.py              # API endpoints
│   ├── engine.py            # Core AI logic
│   ├── models.py            # Pydantic schemas
│   ├── prompts.py           # LLM prompts
│   ├── requirements.txt     # Python dependencies
│   └── sample_report.txt    # Test data
│
└── web/                      # Frontend (Next.js)
    ├── app/
    │   ├── page.tsx         # Main dashboard
    │   └── globals.css      # Global styles
    ├── components/
    │   ├── UploadArea.tsx   # File upload component
    │   ├── ReportView.tsx   # Analysis display
    │   └── VoiceAssistant.tsx # Chat interface
    └── package.json
```

## 🎨 UI Features

- **Dark medical theme** - Reduces eye strain
- **Glassmorphism effects** - Modern, premium feel
- **Responsive design** - Works on all screen sizes
- **Smooth animations** - Professional transitions
- **Accessible** - WCAG compliant

## 🔧 API Endpoints

### `POST /analyze`
Analyzes a medical report

**Request:**
- `file`: PDF/TXT file (multipart/form-data)
- `text`: Raw text (form field)

**Response:**
```json
{
  "structured_data": {
    "report_type": "lab",
    "tests": [...],
    "impressions": [...]
  },
  "patient_explanation": "...",
  "clinician_summary": "..."
}
```

### `POST /chat`
Query the RAG system

**Request:**
```json
{
  "question": "What are the abnormal values?",
  "history": []
}
```

**Response:**
```json
{
  "answer": "Based on the report..."
}
```

### `GET /health`
Health check endpoint

## 🧪 Testing

A sample lab report is provided at `api/sample_report.txt` for testing.

## 🚧 Future Enhancements

- [ ] Multi-patient session management
- [ ] Historical trend analysis
- [ ] Integration with hospital databases
- [ ] Multi-language support
- [ ] Mobile app (React Native)
- [ ] Advanced visualization (charts/graphs)
- [ ] Export to PDF/DOCX
- [ ] Collaborative annotations

## ⚠️ Disclaimer

**This application is NOT a medical device.**

- It does **NOT** provide diagnosis
- It does **NOT** recommend treatments
- It is for **informational purposes only**
- Always consult qualified healthcare professionals

## 📄 License

Educational and research purposes only.

## 🤝 Contributing

This is a design project. For questions or contributions, please contact the development team.

---

**Built with ❤️ for surgical excellence**
