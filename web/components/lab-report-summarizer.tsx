import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Download, Loader2, CheckCircle, Activity, User } from "lucide-react";
import { toast } from "sonner";
import { AnalysisData, Patient } from "@/lib/types";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface LabReportSummarizerProps {
    selectedPatient?: Patient | null;
}

export function LabReportSummarizer({ selectedPatient }: LabReportSummarizerProps) {
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [data, setData] = useState<AnalysisData | null>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const uploadedFile = e.target.files?.[0];
        if (uploadedFile) {
            setFile(uploadedFile);
            setData(null);
            toast.success(`File "${uploadedFile.name}" selected`);
        }
    };

    const handleSummarize = async () => {
        if (!file) return;

        setIsProcessing(true);
        const formData = new FormData();
        formData.append('file', file);
        if (selectedPatient) {
            formData.append('patient_id', selectedPatient.patient_id);
        }

        try {
            const token = localStorage.getItem("token");
            const res = await fetch('http://localhost:8000/analyze', {
                method: 'POST',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
                body: formData,
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({ detail: 'Unknown error' }));
                throw new Error(err.detail || 'Analysis failed');
            }

            const result: AnalysisData = await res.json();
            setData(result);
            toast.success("Analysis complete!");
        } catch (error) {
            console.error(error);
            toast.error(error instanceof Error ? error.message : "Failed to analyze report. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownload = async () => {
        if (!data) return;
        try {
            const response = await fetch('http://localhost:8000/download-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (!response.ok) throw new Error('Download failed');

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `VoxSurg_Report_${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            toast.success("Report downloaded successfully!");
        } catch (e) {
            toast.error("Failed to download PDF.");
        }
    };

    // Chart Data Helper
    const getChartData = (data: AnalysisData) => {
        const flags = data.structured_data.tests.reduce(
            (acc, test) => {
                const flag = test.flag?.toLowerCase() || 'normal';
                if (flag === 'high') acc.high++;
                else if (flag === 'low') acc.low++;
                else if (flag === 'critical') acc.critical++;
                else acc.normal++;
                return acc;
            },
            { normal: 0, high: 0, low: 0, critical: 0 }
        );

        return [
            { name: 'Normal', value: flags.normal, color: '#10b981' },
            { name: 'High', value: flags.high, color: '#f59e0b' },
            { name: 'Low', value: flags.low, color: '#3b82f6' },
            { name: 'Critical', value: flags.critical, color: '#ef4444' }
        ].filter(d => d.value > 0);
    };


    return (
        <Card className="w-full shadow-md border-slate-200">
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
                {!data && (
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors bg-slate-50/50">
                        <input
                            type="file"
                            id="fileUpload"
                            accept=".pdf,.txt"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                        <label htmlFor="fileUpload" className="cursor-pointer w-full h-full block">
                            <div className="flex flex-col items-center gap-3">
                                <div className="bg-blue-50 p-4 rounded-full">
                                    <Upload className="w-8 h-8 text-blue-600" />
                                </div>
                                <div>
                                    <p className="text-slate-700 font-medium">
                                        Click to upload or drag and drop
                                    </p>
                                    <p className="text-sm text-slate-500 mt-1">
                                        PDF or Text Files (MAX. 10MB)
                                    </p>
                                </div>
                            </div>
                        </label>
                    </div>
                )}

                {/* File Info Bar */}
                {file && !data && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-blue-600" />
                            <div>
                                <p className="text-sm font-medium text-slate-900">{file.name}</p>
                                <p className="text-xs text-slate-600">
                                    {(file.size / 1024).toFixed(2)} KB
                                </p>
                            </div>
                        </div>
                        {!isProcessing && (
                            <Button onClick={handleSummarize} size="sm">
                                Generate Summary
                            </Button>
                        )}
                    </div>
                )}

                {/* Processing Indicator */}
                {isProcessing && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 flex flex-col items-center gap-3 animate-pulse">
                        <div className="flex items-center gap-2">
                            <Loader2 className="w-6 h-6 text-amber-600 animate-spin" />
                            <span className="text-lg font-medium text-amber-800">Analyzing Report...</span>
                        </div>
                        <p className="text-sm text-amber-700">Extracting data and identifying abnormalities</p>
                    </div>
                )}

                {/* Analysis Result */}
                {data && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">

                        {/* Action Bar */}
                        <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200">
                            <div className="flex items-center gap-2 text-green-700 font-medium">
                                <CheckCircle className="w-5 h-5" />
                                Analysis Complete
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => { setData(null); setFile(null); }}>
                                    New Upload
                                </Button>
                                <Button onClick={handleDownload} size="sm" className="gap-2 bg-slate-800 text-white hover:bg-slate-700">
                                    <Download className="w-4 h-4" />
                                    Download PDF
                                </Button>
                            </div>
                        </div>

                        {/* Content Grid */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                            {/* Main Summary (Left) */}
                            <div className="lg:col-span-2 space-y-4">
                                <div className="bg-white border rounded-xl p-5 shadow-sm">
                                    <h3 className="flex items-center gap-2 text-lg font-bold text-teal-600 mb-3">
                                        <Activity className="w-5 h-5" /> Clinician Summary
                                    </h3>
                                    <div className="prose prose-sm max-w-none text-slate-600 whitespace-pre-line leading-relaxed">
                                        {data.clinician_summary}
                                    </div>
                                </div>

                                {/* Patient View */}
                                <div className="bg-white border rounded-xl p-5 shadow-sm">
                                    <h3 className="flex items-center gap-2 text-lg font-bold text-indigo-600 mb-3">
                                        <User className="w-5 h-5" /> Patient View
                                    </h3>
                                    <div className="bg-indigo-50/50 rounded-lg p-4 text-slate-700 text-sm whitespace-pre-line leading-relaxed border border-indigo-100">
                                        {data.patient_explanation}
                                    </div>
                                </div>
                            </div>

                            {/* Structured Data & Viz (Right) */}
                            <div className="space-y-4">
                                {/* Pie Chart */}
                                <div className="bg-white border rounded-xl p-4 shadow-sm">
                                    <h4 className="text-sm font-bold text-slate-500 mb-2 uppercase text-center">Findings Overview</h4>
                                    <div className="h-[180px] w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie
                                                    data={getChartData(data)}
                                                    cx="50%"
                                                    cy="50%"
                                                    innerRadius={40}
                                                    outerRadius={60}
                                                    paddingAngle={5}
                                                    dataKey="value"
                                                >
                                                    {getChartData(data).map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                                    ))}
                                                </Pie>
                                                <Tooltip />
                                                <Legend verticalAlign="bottom" iconType="circle" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Key Stats Table */}
                                <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
                                    <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 font-bold text-slate-700 text-sm">
                                        Flagged Results
                                    </div>
                                    <div className="max-h-[300px] overflow-y-auto">
                                        {data.structured_data.tests.filter(t => ['high', 'low', 'critical'].includes((t.flag ?? '').toLowerCase())).length > 0 ? (
                                            <table className="w-full text-sm text-left">
                                                <thead className="text-xs text-slate-500 uppercase bg-slate-50">
                                                    <tr>
                                                        <th className="px-3 py-2">Test</th>
                                                        <th className="px-3 py-2">Val</th>
                                                        <th className="px-3 py-2">Flag</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {data.structured_data.tests
                                                        .filter(t => ['high', 'low', 'critical'].includes((t.flag ?? '').toLowerCase()))
                                                        .map((t, i) => (
                                                            <tr key={i} className="hover:bg-slate-50">
                                                                <td className="px-3 py-2 font-medium text-slate-700 truncate max-w-[100px]">{t.name}</td>
                                                                <td className="px-3 py-2 text-slate-600">{t.value}</td>
                                                                <td className="px-3 py-2">
                                                                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded
                                                        ${(t.flag ?? '').toLowerCase() === 'critical' ? 'bg-red-100 text-red-600' :
                                                                            (t.flag ?? '').toLowerCase() === 'high' ? 'bg-amber-100 text-amber-600' :
                                                                                'bg-blue-100 text-blue-600'}
                                                    `}>
                                                                        {t.flag}
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                </tbody>
                                            </table>
                                        ) : (
                                            <div className="p-4 text-center text-sm text-slate-500">
                                                No abnormal findings.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
