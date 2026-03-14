"use client";
import { useState, useEffect } from "react";
import { User, ShieldCheck, Mic, MicOff, Clock, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function ProfilePanel() {
    const [doctorName, setDoctorName] = useState("");
    const [historyCount, setHistoryCount] = useState<number | null>(null);
    const [isRecordingEnroll, setIsRecordingEnroll] = useState(false);
    const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
    const [audioChunks, setAudioChunks] = useState<BlobPart[]>([]);

    useEffect(() => {
        const name = sessionStorage.getItem("doctorName") || localStorage.getItem("doctorName") || "Doctor";
        setDoctorName(name);

        const loadCount = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch("http://localhost:8000/analysis-history", {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                    const data = await res.json();
                    setHistoryCount(data.length);
                }
            } catch { /* silent */ }
        };
        loadCount();
    }, []);

    const handleReEnrollVoice = async () => {
        if (isRecordingEnroll) {
            mediaRecorder?.stop();
            setIsRecordingEnroll(false);
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            const chunks: BlobPart[] = [];

            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = async () => {
                stream.getTracks().forEach(t => t.stop());
                const blob = new Blob(chunks, { type: "audio/webm" });
                const formData = new FormData();
                formData.append("file", blob, "voiceprint.webm");

                try {
                    const token = localStorage.getItem("token");
                    const res = await fetch("http://localhost:8000/enroll-voice", {
                        method: "POST",
                        headers: { Authorization: `Bearer ${token}` },
                        body: formData,
                    });
                    if (!res.ok) {
                        const err = await res.json();
                        throw new Error(err.detail);
                    }
                    toast.success("Voice re-enrolled successfully!");
                } catch (e: any) {
                    toast.error(`Re-enrollment failed: ${e.message}`);
                }
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecordingEnroll(true);
            toast.info("Recording... Click again to stop (speak for 5-10 seconds)");
        } catch {
            toast.error("Could not access microphone.");
        }
    };

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <Card className="shadow-sm border-slate-200">
                <CardHeader className="border-b bg-gradient-to-r from-teal-50 to-blue-50">
                    <div className="flex items-center gap-4">
                        <div className="bg-gradient-to-br from-teal-500 to-blue-600 p-4 rounded-full shadow-md">
                            <User className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900">Dr. {doctorName}</h2>
                            <p className="text-slate-500 text-sm">Surgical Intelligence Dashboard</p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-teal-50 border border-teal-100 rounded-xl p-4 text-center">
                            <Activity className="w-6 h-6 text-teal-600 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-teal-700">{historyCount ?? "—"}</p>
                            <p className="text-xs text-slate-500">Total Analyses</p>
                        </div>
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
                            <ShieldCheck className="w-6 h-6 text-blue-600 mx-auto mb-1" />
                            <p className="text-2xl font-bold text-blue-700">2FA</p>
                            <p className="text-xs text-slate-500">Voice + Password</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card className="shadow-sm border-slate-200">
                <CardHeader className="pb-3">
                    <CardTitle className="text-slate-800 flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-teal-600" />
                        Security
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
                        <ShieldCheck className="w-5 h-5 text-green-600 shrink-0" />
                        <div>
                            <p className="font-medium text-green-800">Two-Factor Authentication Active</p>
                            <p className="text-xs text-green-700">Password + voice biometric authentication enabled</p>
                        </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="font-medium text-slate-800">Voice Biometric</p>
                                <p className="text-xs text-slate-500">Re-enroll your voiceprint if recognition fails</p>
                            </div>
                            <Button
                                onClick={handleReEnrollVoice}
                                variant={isRecordingEnroll ? "destructive" : "outline"}
                                size="sm"
                                className="gap-2"
                            >
                                {isRecordingEnroll ? <><MicOff className="w-4 h-4" /> Stop</> : <><Mic className="w-4 h-4" /> Re-enroll Voice</>}
                            </Button>
                        </div>
                        {isRecordingEnroll && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-center gap-2 animate-pulse">
                                <div className="w-2 h-2 bg-red-500 rounded-full" />
                                <p className="text-sm text-red-700">Recording... Speak clearly for 5–10 seconds, then click Stop.</p>
                            </div>
                        )}
                    </div>

                    <div className="border border-slate-200 rounded-xl p-4">
                        <div className="flex items-center gap-2 text-slate-600">
                            <Clock className="w-4 h-4" />
                            <p className="text-sm">Session expires after <span className="font-semibold">24 hours</span></p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
