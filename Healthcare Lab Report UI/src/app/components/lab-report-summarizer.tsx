import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Upload, FileText, Download, Loader2, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export function LabReportSummarizer() {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [summaryReady, setSummaryReady] = useState(false);
  const [summary, setSummary] = useState("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (uploadedFile) {
      // Validate file type
      const validTypes = ["application/pdf", "image/png", "image/jpeg", "image/jpg"];
      if (!validTypes.includes(uploadedFile.type)) {
        toast.error("Please upload a PDF or image file (PNG, JPG)");
        return;
      }
      
      setFile(uploadedFile);
      setSummaryReady(false);
      setSummary("");
      toast.success(`File "${uploadedFile.name}" uploaded successfully`);
    }
  };

  const handleSummarize = async () => {
    if (!file) return;

    setIsProcessing(true);
    
    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 2500));

    // Mock summary generation
    const mockSummary = `Lab Report Summary - ${new Date().toLocaleDateString()}

PATIENT OVERVIEW:
- Test Date: ${new Date().toLocaleDateString()}
- Report Type: Comprehensive Metabolic Panel

KEY FINDINGS:
• Blood Glucose: 95 mg/dL (Normal range: 70-100 mg/dL) ✓
• Hemoglobin A1C: 5.4% (Normal range: <5.7%) ✓
• Total Cholesterol: 198 mg/dL (Desirable: <200 mg/dL) ✓
• LDL Cholesterol: 120 mg/dL (Optimal: <100 mg/dL) ⚠️
• HDL Cholesterol: 55 mg/dL (Optimal: >40 mg/dL) ✓
• Triglycerides: 115 mg/dL (Normal: <150 mg/dL) ✓
• Creatinine: 1.0 mg/dL (Normal range: 0.7-1.3 mg/dL) ✓
• eGFR: >60 mL/min/1.73m² (Normal kidney function) ✓

CLINICAL INTERPRETATION:
Overall results indicate normal metabolic function. LDL cholesterol is slightly elevated and may benefit from dietary modifications or monitoring. All other parameters are within normal limits.

RECOMMENDATIONS:
1. Continue current medication regimen
2. Consider lifestyle modifications for LDL management
3. Follow-up testing in 6 months
4. No immediate intervention required`;

    setSummary(mockSummary);
    setSummaryReady(true);
    setIsProcessing(false);
    toast.success("Summary generated successfully!");
  };

  const handleDownload = () => {
    if (!summary) return;

    const blob = new Blob([summary], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `lab-report-summary-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Summary downloaded successfully!");
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="bg-blue-100 p-2 rounded-lg">
            <FileText className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <CardTitle>Lab Report Summarizer</CardTitle>
            <CardDescription>
              Upload lab reports and get AI-powered summaries with key insights
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Upload Section */}
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
          <input
            type="file"
            id="fileUpload"
            accept=".pdf,.png,.jpg,.jpeg"
            onChange={handleFileUpload}
            className="hidden"
          />
          <label htmlFor="fileUpload" className="cursor-pointer">
            <div className="flex flex-col items-center gap-3">
              <div className="bg-blue-50 p-4 rounded-full">
                <Upload className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <p className="text-gray-700">
                  Click to upload or drag and drop
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  PDF, PNG, JPG (MAX. 10MB)
                </p>
              </div>
            </div>
          </label>
        </div>

        {/* File Info */}
        {file && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-900">{file.name}</p>
                <p className="text-xs text-gray-600">
                  {(file.size / 1024).toFixed(2)} KB
                </p>
              </div>
            </div>
            {!isProcessing && !summaryReady && (
              <Button onClick={handleSummarize} size="sm">
                Generate Summary
              </Button>
            )}
          </div>
        )}

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-amber-600 animate-spin" />
            <p className="text-sm text-amber-900">
              Analyzing report and generating summary...
            </p>
          </div>
        )}

        {/* Summary Ready */}
        {summaryReady && (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <p className="text-sm text-green-900">
                  Summary generated successfully!
                </p>
              </div>
              <Button onClick={handleDownload} size="sm" className="gap-2">
                <Download className="w-4 h-4" />
                Download Summary
              </Button>
            </div>

            {/* Summary Preview */}
            <div className="bg-white border border-gray-200 rounded-lg p-4 max-h-96 overflow-y-auto">
              <h4 className="text-sm text-gray-700 mb-3">Summary Preview:</h4>
              <pre className="text-sm text-gray-800 whitespace-pre-wrap font-sans">
                {summary}
              </pre>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
