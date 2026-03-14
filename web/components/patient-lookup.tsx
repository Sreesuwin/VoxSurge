"use client";
import { useState } from "react";
import { Search, User, AlertTriangle, Pill, Activity, FileText, ChevronDown, ChevronUp, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Patient } from "@/lib/types";
import { toast } from "sonner";

interface PatientLookupProps {
    onSelectPatient?: (patient: Patient | null) => void;
    selectedPatient?: Patient | null;
}

export function PatientLookup({ onSelectPatient, selectedPatient }: PatientLookupProps) {
    const [search, setSearch] = useState("");
    const [results, setResults] = useState<Patient[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [viewPatient, setViewPatient] = useState<Patient | null>(null);
    const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

    const handleSearch = async () => {
        if (!search.trim()) return;
        setIsSearching(true);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`http://localhost:8000/patients?search=${encodeURIComponent(search)}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error("Search failed");
            const data: Patient[] = await res.json();
            setResults(data);
            if (data.length === 0) toast.info("No patients found.");
        } catch {
            toast.error("Failed to search patients.");
        } finally {
            setIsSearching(false);
        }
    };

    const toggleSection = (key: string) =>
        setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));

    const flagColors: Record<string, string> = {
        ALLERGY: "bg-red-50 border-red-200 text-red-700",
        DIABETES: "bg-amber-50 border-amber-200 text-amber-700",
        CARDIAC: "bg-orange-50 border-orange-200 text-orange-700",
        HYPERTENSION: "bg-yellow-50 border-yellow-200 text-yellow-700",
        default: "bg-slate-50 border-slate-200 text-slate-700",
    };

    const getFlagColor = (flag: string) => {
        const key = Object.keys(flagColors).find(k => flag.startsWith(k));
        return key ? flagColors[key] : flagColors.default;
    };

    return (
        <div className="space-y-6">
            <Card className="shadow-sm border-slate-200">
                <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-slate-800">
                        <Search className="w-5 h-5 text-teal-600" />
                        Patient Lookup
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex gap-2">
                        <Input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Search by name or Patient ID (e.g. PAT-001)..."
                            onKeyDown={e => e.key === "Enter" && handleSearch()}
                            className="flex-1"
                        />
                        <Button onClick={handleSearch} disabled={isSearching} className="bg-teal-600 hover:bg-teal-700">
                            {isSearching ? "Searching..." : "Search"}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Search Results */}
            {results.length > 0 && !viewPatient && (
                <Card className="shadow-sm border-slate-200">
                    <CardContent className="pt-4">
                        <div className="divide-y divide-slate-100">
                            {results.map(p => (
                                <div key={p.patient_id} className="flex items-center justify-between py-3 hover:bg-slate-50 px-2 rounded-lg transition-colors">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-teal-100 p-2 rounded-full">
                                            <User className="w-4 h-4 text-teal-600" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-slate-800">{p.name}</p>
                                            <p className="text-xs text-slate-500">{p.patient_id} · {p.age}y · {p.gender} · {p.blood_type}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" onClick={() => setViewPatient(p)}>
                                            View Details
                                        </Button>
                                        {onSelectPatient && (
                                            <Button
                                                size="sm"
                                                className={selectedPatient?.patient_id === p.patient_id ? "bg-green-600 hover:bg-green-700" : "bg-teal-600 hover:bg-teal-700"}
                                                onClick={() => {
                                                    onSelectPatient(selectedPatient?.patient_id === p.patient_id ? null : p);
                                                    toast.success(selectedPatient?.patient_id === p.patient_id ? "Patient deselected" : `${p.name} selected for analysis`);
                                                }}
                                            >
                                                {selectedPatient?.patient_id === p.patient_id ? "Selected ✓" : "Select"}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Patient Detail View */}
            {viewPatient && (
                <Card className="shadow-sm border-slate-200">
                    <CardHeader className="border-b bg-slate-50/50">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="bg-teal-100 p-3 rounded-full">
                                    <User className="w-6 h-6 text-teal-600" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold text-slate-900">{viewPatient.name}</h2>
                                    <p className="text-sm text-slate-500">
                                        {viewPatient.patient_id} · {viewPatient.age} years · {viewPatient.gender} · Blood Type: <span className="font-semibold text-teal-600">{viewPatient.blood_type}</span>
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                {onSelectPatient && (
                                    <Button
                                        size="sm"
                                        className={selectedPatient?.patient_id === viewPatient.patient_id ? "bg-green-600 hover:bg-green-700" : "bg-teal-600 hover:bg-teal-700"}
                                        onClick={() => {
                                            onSelectPatient(selectedPatient?.patient_id === viewPatient.patient_id ? null : viewPatient);
                                            toast.success(selectedPatient?.patient_id === viewPatient.patient_id ? "Patient deselected" : `${viewPatient.name} selected`);
                                        }}
                                    >
                                        {selectedPatient?.patient_id === viewPatient.patient_id ? "Selected ✓" : "Select for Analysis"}
                                    </Button>
                                )}
                                <Button size="sm" variant="ghost" onClick={() => setViewPatient(null)}>
                                    <X className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">

                        {/* Critical Flags */}
                        {viewPatient.flags.length > 0 && (
                            <div className="space-y-2">
                                <button
                                    className="flex items-center justify-between w-full text-left"
                                    onClick={() => toggleSection("flags")}
                                >
                                    <h3 className="flex items-center gap-2 font-bold text-red-600">
                                        <AlertTriangle className="w-4 h-4" /> Critical Safety Flags ({viewPatient.flags.length})
                                    </h3>
                                    {expandedSections["flags"] ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                                {(expandedSections["flags"] !== false) && (
                                    <div className="space-y-2">
                                        {viewPatient.flags.map((flag, i) => (
                                            <div key={i} className={`border rounded-lg px-3 py-2 text-sm font-medium ${getFlagColor(flag)}`}>
                                                ⚠ {flag}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Allergies */}
                            <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                                <h4 className="flex items-center gap-1 text-sm font-bold text-red-600 mb-2">
                                    <AlertTriangle className="w-3 h-3" /> Allergies
                                </h4>
                                {viewPatient.allergies.length === 0
                                    ? <p className="text-xs text-slate-500">None recorded</p>
                                    : viewPatient.allergies.map((a, i) => (
                                        <span key={i} className="inline-block bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full mr-1 mb-1">{a}</span>
                                    ))}
                            </div>

                            {/* Conditions */}
                            <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                                <h4 className="flex items-center gap-1 text-sm font-bold text-amber-700 mb-2">
                                    <Activity className="w-3 h-3" /> Chronic Conditions
                                </h4>
                                {viewPatient.chronic_diseases.length === 0
                                    ? <p className="text-xs text-slate-500">None recorded</p>
                                    : viewPatient.chronic_diseases.map((d, i) => (
                                        <div key={i} className="text-xs text-amber-800 py-0.5">• {d}</div>
                                    ))}
                            </div>

                            {/* Medications */}
                            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                                <h4 className="flex items-center gap-1 text-sm font-bold text-blue-600 mb-2">
                                    <Pill className="w-3 h-3" /> Current Medications
                                </h4>
                                {viewPatient.current_medications.length === 0
                                    ? <p className="text-xs text-slate-500">None recorded</p>
                                    : viewPatient.current_medications.map((m, i) => (
                                        <div key={i} className="text-xs text-blue-800 py-0.5">• {m}</div>
                                    ))}
                            </div>
                        </div>

                        {/* Previous Reports */}
                        {viewPatient.previous_reports.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="flex items-center gap-2 font-bold text-slate-700">
                                    <FileText className="w-4 h-4" /> Previous Reports
                                </h3>
                                <div className="space-y-2">
                                    {viewPatient.previous_reports.map((r, i) => (
                                        <div key={i} className="bg-white border border-slate-200 rounded-lg p-3">
                                            <p className="text-xs font-semibold text-teal-600 mb-1">{r.date}</p>
                                            <p className="text-sm text-slate-700">{r.summary}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
