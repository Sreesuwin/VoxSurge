import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { LabReportSummarizer } from "../components/lab-report-summarizer";
import { RagModel } from "../components/rag-model";
import { Button } from "../components/ui/button";
import { LogOut, User } from "lucide-react";

export function DashboardPage() {
  const navigate = useNavigate();
  const [doctorName, setDoctorName] = useState("");
  const [doctorId, setDoctorId] = useState("");

  useEffect(() => {
    const name = sessionStorage.getItem("doctorName");
    const id = sessionStorage.getItem("doctorId");
    
    if (!name || !id) {
      navigate("/");
      return;
    }
    
    setDoctorName(name);
    setDoctorId(id);
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl text-gray-900">Healthcare AI Assistant</h1>
              <p className="text-sm text-gray-600 mt-1">
                Intelligent tools for modern healthcare professionals
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <div className="flex items-center gap-2 text-gray-900">
                  <User className="w-4 h-4" />
                  <span>{doctorName}</span>
                </div>
                <div className="text-sm text-gray-600">ID: {doctorId}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="gap-2"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Lab Report Summarizer Section */}
        <LabReportSummarizer />

        {/* RAG Model Section */}
        <RagModel />
      </main>
    </div>
  );
}
