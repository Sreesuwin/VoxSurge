"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Stethoscope, Lock, Mic, Square } from "lucide-react";

export default function LoginPage() {
  const [doctorName, setDoctorName] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  
  // Voice Auth State
  const [isVoiceStep, setIsVoiceStep] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceEnrolled, setVoiceEnrolled] = useState(false);
  const [tempToken, setTempToken] = useState<string | null>(null);
  
  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorName || !password) return;

    setIsLoading(true);
    setErrorMsg("");

    try {
      if (isRegistering) {
        // Register User
        const res = await fetch("http://localhost:8000/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: doctorName, password: password }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.detail || "Registration failed");
        }
        setIsRegistering(false);
        setErrorMsg("Registration successful. Please log in.");
      } else {
        // Login User
        const formData = new URLSearchParams();
        formData.append("username", doctorName);
        formData.append("password", password);

        const res = await fetch("http://localhost:8000/login", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: formData,
        });

        if (!res.ok) throw new Error("Invalid username or password");
        const data = await res.json();

        setVoiceEnrolled(data.voice_enrolled);
        setTempToken(data.access_token);
        setIsVoiceStep(true);
        setErrorMsg(data.voice_enrolled ? "Please verify your voice to continue." : "Please enroll your voice for 2FA.");
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      mediaRecorder.current = recorder;
      audioChunks.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/wav" });
        await handleVoiceSubmit(audioBlob);
      };

      recorder.start();
      setIsRecording(true);
      setErrorMsg("");
    } catch (err) {
      setErrorMsg("Microphone access denied or error occurred.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
      setIsLoading(true);
    }
  };

  const handleVoiceSubmit = async (blob: Blob) => {
    try {
      const formData = new FormData();
      // append file with a mock name
      formData.append("file", blob, "voice.wav");

      if (!voiceEnrolled) {
        // Enrollment process
        if (!tempToken) throw new Error("Missing auth token for enrollment.");
        
        const res = await fetch("http://localhost:8000/enroll-voice", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${tempToken}`
          },
          body: formData
        });

        if (!res.ok) throw new Error("Failed to enroll voice.");
        
        // Enrollment success, proceed to dashboard
        completeLogin(tempToken);
      } else {
        // Verification process
        formData.append("username", doctorName);
        const res = await fetch("http://localhost:8000/verify-voice", {
          method: "POST",
          body: formData
        });

        if (!res.ok) {
           const errData = await res.json();
           throw new Error(errData.detail || "Voice verification failed.");
        }
        
        const data = await res.json();
        const fullToken = data.access_token;
        completeLogin(fullToken);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
      setIsLoading(false);
    }
  };

  const completeLogin = (token: string) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("token", token);
      sessionStorage.setItem("doctorName", doctorName);
    }
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black p-4">
      <Card className="w-full max-w-md shadow-2xl border-slate-800 bg-slate-900/50 backdrop-blur-xl">
        <CardHeader className="space-y-4 text-center">
          <div className="flex justify-center mb-2">
            <div className="bg-gradient-to-tr from-teal-500 to-blue-600 p-4 rounded-2xl shadow-lg shadow-teal-500/20 ring-1 ring-white/10">
              <Stethoscope className="w-10 h-10 text-white" />
            </div>
          </div>
          <div className="space-y-2">
            <CardTitle className="text-3xl font-bold text-white tracking-tight">
              Vox<span className="text-teal-400">Surg</span>
            </CardTitle>
            <CardDescription className="text-slate-400 text-base">
              {isVoiceStep ? "Biometric Authentication" : "AI-Powered Surgical Intelligence Platform"}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {!isVoiceStep ? (
            <form onSubmit={handleAuth} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="doctorName" className="text-slate-300">Doctor Name (Username)</Label>
                <div className="relative">
                  <Input
                    id="doctorName"
                    type="text"
                    placeholder="dr_john_smith"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    required
                    className="h-11 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500/20 transition-all pl-4"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-11 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus:border-teal-500 focus:ring-teal-500/20 transition-all pl-10"
                  />
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                </div>
              </div>

              {errorMsg && (
                <p className={`text-sm text-center ${errorMsg.includes("successful") ? "text-teal-400" : "text-red-400"}`}>
                  {errorMsg}
                </p>
              )}

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 text-base font-semibold bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 border-0 shadow-lg shadow-teal-900/20 transition-all duration-300 hover:scale-[1.02]"
              >
                {isLoading ? "Processing..." : (isRegistering ? "Register Account" : "Access Dashboard")}
              </Button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  className="text-sm text-teal-400 hover:text-teal-300 transition-colors"
                  onClick={() => {
                    setIsRegistering(!isRegistering);
                    setErrorMsg("");
                  }}
                >
                  {isRegistering ? "Already have an account? Sign In" : "Need an account? Register Profile"}
                </button>
              </div>

              <p className="text-xs text-center text-slate-500 mt-4">
                Authorized personnel only. All access is logged.
              </p>
            </form>
          ) : (
             <div className="space-y-6 text-center">
                <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
                  <p className="text-slate-300 mb-6 text-sm">
                    {voiceEnrolled 
                      ? "Please read the phrase to verify your identity:" 
                      : "Please read the phrase to enroll your Voice 2FA:"}
                  </p>
                  <p className="text-xl font-mono text-teal-400 font-semibold mb-6 italic tracking-wide">
                    "VoxSurg secure authentication initiated."
                  </p>

                  <div className="flex justify-center">
                     {isRecording ? (
                        <Button
                          onClick={stopRecording}
                          variant="destructive"
                          className="h-14 w-14 rounded-full animate-pulse shadow-lg shadow-red-500/50"
                        >
                           <Square className="h-6 w-6" />
                        </Button>
                     ) : (
                        <Button
                          onClick={startRecording}
                          disabled={isLoading}
                          className="h-14 w-14 rounded-full bg-slate-700 hover:bg-slate-600 border-slate-600 text-teal-400 hover:text-teal-300 transition-all shadow-lg hover:shadow-teal-500/20 border"
                        >
                           <Mic className="h-6 w-6" />
                        </Button>
                     )}
                  </div>
                  <p className="text-xs text-slate-500 mt-4">
                     {isRecording ? "Recording... Click square to stop and verify." : "Click the mic, read the phrase, then stop the recording."}
                  </p>
                </div>

                {errorMsg && (
                    <p className="text-sm text-center text-red-400 mt-2">
                      {errorMsg}
                    </p>
                )}
                {isLoading && !errorMsg && !isRecording && (
                    <p className="text-sm text-center text-teal-400 mt-2 animate-pulse">
                      Analyzing Voiceprint via AI...
                    </p>
                )}

                <Button 
                   variant="ghost" 
                   onClick={() => setIsVoiceStep(false)}
                   className="text-slate-400 hover:text-white"
                >
                   Cancel
                </Button>
             </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
