"use client";
import { useState, useEffect } from "react";
import { Clock, User, FileText, ChevronDown, ChevronUp, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalysisHistoryEntry } from "@/lib/types";
import { toast } from "sonner";

export function AnalysisHistory() {
    const [history, setHistory] = useState<AnalysisHistoryEntry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expanded, setExpanded] = useState<number | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch("http://localhost:8000/analysis-history", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok) throw new Error();
                setHistory(await res.json());
            } catch {
                toast.error("Failed to load analysis history.");
            } finally {
                setIsLoading(false);
            }
        };
        load();
    }, []);

    const formatDate = (iso: string) => {
        const d = new Date(iso);
        return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) +
            " " + d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    };

    const flagCount = (entry: AnalysisHistoryEntry) =>
        entry.structured_data.tests.filter(t =>
            ["high", "low", "critical"].includes((t.flag ?? "").toLowerCase())
        ).length;

    return (
        <div className="space-y-4">
            <Card className="shadow-sm border-slate-200">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-slate-800">
                        <Clock className="w-5 h-5 text-teal-600" />
                        Analysis History
                        {history.length > 0 && (
                            <span className="ml-auto text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                {history.length} records
                            </span>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="text-center py-8 text-slate-400">Loading history...</div>
                    ) : history.length === 0 ? (
                        <div className="text-center py-12 space-y-2">
                            <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                            <p className="text-slate-500">No analyses yet. Upload a lab report to get started.</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {history.map(entry => (
                                <div key={entry.id} className="border border-slate-200 rounded-xl overflow-hidden">
                                    <button
                                        className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors text-left"
                                        onClick={() => setExpanded(expanded === entry.id ? null : entry.id)}
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="bg-teal-100 p-2 rounded-full shrink-0">
                                                <Activity className="w-4 h-4 text-teal-600" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-medium text-slate-800 capitalize">
                                                        {entry.structured_data.report_type || "Lab Report"}
                                                    </span>
                                                    {entry.patient_name && (
                                                        <span className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                                            <User className="w-3 h-3" />{entry.patient_name}
                                                        </span>
                                                    )}
                                                    {flagCount(entry) > 0 && (
                                                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                                                            {flagCount(entry)} flagged
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    {entry.report_filename || "Text input"} · {entry.created_at ? formatDate(entry.created_at) : "—"}
                                                </p>
                                            </div>
                                        </div>
                                        {expanded === entry.id ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                                    </button>

                                    {expanded === entry.id && (
                                        <div className="border-t border-slate-100 p-4 space-y-4 bg-slate-50/50">
                                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                    <h4 className="font-semibold text-teal-700 mb-2 text-sm">Clinician Summary</h4>
                                                    <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{entry.clinician_summary}</p>
                                                </div>
                                                <div className="bg-white border border-slate-200 rounded-xl p-4">
                                                    <h4 className="font-semibold text-indigo-700 mb-2 text-sm">Patient Explanation</h4>
                                                    <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">{entry.patient_explanation}</p>
                                                </div>
                                            </div>
                                            {entry.structured_data.tests.length > 0 && (
                                                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                                                    <div className="bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 uppercase">Test Results</div>
                                                    <table className="w-full text-sm">
                                                        <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                                                            <tr>
                                                                <th className="px-4 py-2 text-left">Test</th>
                                                                <th className="px-4 py-2 text-left">Value</th>
                                                                <th className="px-4 py-2 text-left">Normal Range</th>
                                                                <th className="px-4 py-2 text-left">Flag</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-slate-100">
                                                            {entry.structured_data.tests.map((t, i) => (
                                                                <tr key={i} className="hover:bg-slate-50">
                                                                    <td className="px-4 py-2 font-medium text-slate-700">{t.name}</td>
                                                                    <td className="px-4 py-2 text-slate-600">{t.value}</td>
                                                                    <td className="px-4 py-2 text-slate-500">{t.normal_range}</td>
                                                                    <td className="px-4 py-2">
                                                                        {t.flag && (
                                                                            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded
                                                                                ${(t.flag ?? "").toLowerCase() === "critical" ? "bg-red-100 text-red-600" :
                                                                                    (t.flag ?? "").toLowerCase() === "high" ? "bg-amber-100 text-amber-600" :
                                                                                        (t.flag ?? "").toLowerCase() === "low" ? "bg-blue-100 text-blue-600" :
                                                                                            "bg-green-100 text-green-600"}`}>
                                                                                {t.flag}
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
