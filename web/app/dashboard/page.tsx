"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LabReportSummarizer } from "@/components/lab-report-summarizer";
import { RagModel } from "@/components/rag-model";
import { PatientLookup } from "@/components/patient-lookup";
import { AnalysisHistory } from "@/components/analysis-history";
import { ProfilePanel } from "@/components/profile-panel";
import { Button } from "@/components/ui/button";
import {
    LogOut, User, Activity, ShieldCheck, Stethoscope,
    LayoutDashboard, Users, Clock, UserCircle, ChevronRight,
    AlertTriangle, X
} from "lucide-react";
import { Patient } from "@/lib/types";
import { toast } from "sonner";

type NavTab = "dashboard" | "patients" | "history" | "profile";

export default function DashboardPage() {
    const router = useRouter();
    const [doctorName, setDoctorName] = useState("");
    const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const token = localStorage.getItem("token");
            const name = sessionStorage.getItem("doctorName");
            if (!token) { router.push("/"); return; }
            setDoctorName(name || "Doctor");
        }
    }, [router]);

    const handleLogout = () => {
        if (typeof window !== "undefined") {
            localStorage.removeItem("token");
            sessionStorage.clear();
            router.push("/");
        }
    };

    const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
        { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
        { id: "patients", label: "Patients", icon: <Users className="w-5 h-5" /> },
        { id: "history", label: "History", icon: <Clock className="w-5 h-5" /> },
        { id: "profile", label: "Profile", icon: <UserCircle className="w-5 h-5" /> },
    ];

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col">
            {/* Top Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
                <div className="px-4 sm:px-6 py-3">
                    <div className="flex items-center justify-between">
                        {/* Logo */}
                        <div className="flex items-center gap-3">
                            <div className="bg-gradient-to-tr from-teal-500 to-blue-600 p-2 rounded-lg shadow-sm">
                                <Stethoscope className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                                    Vox<span className="text-teal-600">Surg</span>
                                </h1>
                                <p className="text-xs text-slate-500 font-medium tracking-wide uppercase hidden sm:block">
                                    Surgical Intelligence Dashboard
                                </p>
                            </div>
                        </div>

                        {/* Desktop Nav */}
                        <nav className="hidden md:flex items-center gap-1">
                            {navItems.map(item => (
                                <button
                                    key={item.id}
                                    onClick={() => setActiveTab(item.id)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors
                                        ${activeTab === item.id
                                            ? "bg-teal-50 text-teal-700"
                                            : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                                        }`}
                                >
                                    {item.icon}
                                    {item.label}
                                </button>
                            ))}
                        </nav>

                        {/* Right: user + logout */}
                        <div className="flex items-center gap-3">
                            <div className="hidden sm:flex items-center gap-2 text-slate-700 font-medium text-sm border-r pr-4 border-slate-200">
                                <User className="w-4 h-4 text-slate-400" />
                                Dr. {doctorName}
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleLogout}
                                className="gap-2 text-slate-600 hover:text-red-600 hover:bg-red-50"
                            >
                                <LogOut className="w-4 h-4" />
                                <span className="hidden sm:inline">Logout</span>
                            </Button>
                            {/* Mobile hamburger */}
                            <button
                                className="md:hidden p-2 rounded-lg hover:bg-slate-100"
                                onClick={() => setSidebarOpen(true)}
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Mobile Nav Drawer */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 md:hidden">
                    <div className="absolute inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
                    <div className="absolute left-0 top-0 bottom-0 w-64 bg-white shadow-xl p-4 space-y-2">
                        <div className="flex items-center justify-between mb-4">
                            <span className="font-bold text-slate-800">Menu</span>
                            <button onClick={() => setSidebarOpen(false)}>
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        {navItems.map(item => (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                                className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-colors
                                    ${activeTab === item.id ? "bg-teal-50 text-teal-700" : "text-slate-700 hover:bg-slate-100"}`}
                            >
                                {item.icon}
                                {item.label}
                                <ChevronRight className="w-4 h-4 ml-auto" />
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Selected Patient Banner */}
            {selectedPatient && activeTab === "dashboard" && (
                <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2">
                    <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-amber-800 text-sm">
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                            <span>
                                <span className="font-semibold">Patient context active:</span>{" "}
                                {selectedPatient.name} ({selectedPatient.patient_id})
                                {selectedPatient.flags.length > 0 && (
                                    <span className="ml-2 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">
                                        {selectedPatient.flags.length} safety flags
                                    </span>
                                )}
                                {selectedPatient.allergies.length > 0 && (
                                    <span className="ml-1 bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">
                                        Allergies: {selectedPatient.allergies.join(", ")}
                                    </span>
                                )}
                            </span>
                        </div>
                        <button
                            className="text-amber-600 hover:text-amber-800 shrink-0"
                            onClick={() => setSelectedPatient(null)}
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">

                {/* Dashboard Tab */}
                {activeTab === "dashboard" && (
                    <div className="space-y-4">
                        {/* Patient Selector (compact) */}
                        <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3 shadow-sm">
                            <Users className="w-4 h-4 text-teal-600 shrink-0" />
                            <span className="text-sm text-slate-600">Patient context:</span>
                            {selectedPatient ? (
                                <div className="flex items-center gap-2 flex-1">
                                    <span className="bg-teal-100 text-teal-800 text-sm px-3 py-1 rounded-full font-medium">
                                        {selectedPatient.name} ({selectedPatient.patient_id})
                                    </span>
                                    <button onClick={() => setSelectedPatient(null)} className="text-slate-400 hover:text-red-500">
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    onClick={() => setActiveTab("patients")}
                                    className="text-sm text-teal-600 hover:text-teal-800 font-medium underline underline-offset-2"
                                >
                                    Select a patient →
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 min-h-[calc(100vh-220px)]">
                            <div className="xl:col-span-2">
                                <LabReportSummarizer
                                    selectedPatient={selectedPatient}
                                />
                            </div>
                            <div className="xl:col-span-1 min-h-[600px]">
                                <RagModel selectedPatient={selectedPatient} />
                            </div>
                        </div>
                    </div>
                )}

                {/* Patients Tab */}
                {activeTab === "patients" && (
                    <PatientLookup
                        selectedPatient={selectedPatient}
                        onSelectPatient={(p) => {
                            setSelectedPatient(p);
                            if (p) {
                                toast.success(`${p.name} selected — switch to Dashboard to analyse`);
                            }
                        }}
                    />
                )}

                {/* History Tab */}
                {activeTab === "history" && <AnalysisHistory />}

                {/* Profile Tab */}
                {activeTab === "profile" && <ProfilePanel />}
            </main>

            {/* Footer */}
            <footer className="border-t bg-white border-slate-200 py-4 mt-auto">
                <div className="max-w-7xl mx-auto px-4 text-center text-slate-400 text-sm">
                    <div className="flex justify-center items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-teal-500" />
                        <span>HIPAA Compliant · © {new Date().getFullYear()} VoxSurg AI</span>
                    </div>
                </div>
            </footer>
        </div>
    );
}
