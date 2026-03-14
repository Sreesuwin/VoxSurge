import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    MessageSquare,
    Mic,
    Send,
    MicOff,
    Bot,
    User as UserIcon,
    Volume2,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Patient } from "@/lib/types";

interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
}

interface RagModelProps {
    selectedPatient?: Patient | null;
}

export function RagModel({ selectedPatient }: RagModelProps) {
    // Start with empty messages to avoid hydration mismatch
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState("");
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [activeMode, setActiveMode] = useState<"chat" | "voice">("chat");
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);
    const handleSendMessageRef = useRef<(text: string) => Promise<void>>(null);

    // Initialize welcome message on mount (client-only)
    useEffect(() => {
        setMessages([
            {
                id: "1",
                role: "assistant",
                content: "Hello! I'm VoxSurg, your AI assistant. I have access to the analyzed report. Ask me anything about the patient's condition.",
                timestamp: new Date(),
            },
        ]);
    }, []);

    // Auto scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Initialize speech recognition
    useEffect(() => {
        if (typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
            const SpeechRecognition =
                (window as any).SpeechRecognition ||
                (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;

            recognitionRef.current.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                handleSendMessageRef.current?.(transcript);
            };

            recognitionRef.current.onerror = (event: any) => {
                console.error("Speech recognition error:", event.error);
                setIsRecording(false);
                toast.error("Error with speech recognition. Please try again.");
            };

            recognitionRef.current.onend = () => {
                setIsRecording(false);
            };
        }
    }, []);

    const handleSendMessage = async (text: string) => {
        if (!text.trim() || isProcessing) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: "user",
            content: text,
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInputText("");
        setIsProcessing(true);

        try {
            const res = await fetch('http://localhost:8000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    question: text,
                    patient_id: selectedPatient?.patient_id ?? null,
                }),
            });

            if (!res.ok) {
                const errText = await res.text();
                throw new Error(`Server returned ${res.status}: ${errText}`);
            }

            const data = await res.json();
            const responseContent = data.response;

            const assistantMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content: responseContent,
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, assistantMessage]);

            // Speak response in voice mode
            if (activeMode === "voice") {
                speakText(responseContent);
            }

        } catch (error) {
            console.error("Chat Error:", error);
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                role: "assistant",
                content: error instanceof Error ? `Error: ${error.message}` : "I'm sorry, I encountered an error. Please make sure the backend is running.",
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
            toast.error(error instanceof Error ? error.message : "Failed to get response from AI");
        } finally {
            setIsProcessing(false);
        }
    };

    // Keep ref in sync so speech recognition callback always uses the latest version
    handleSendMessageRef.current = handleSendMessage;

    const handleTextSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleSendMessage(inputText);
    };

    const toggleRecording = () => {
        if (!recognitionRef.current) {
            toast.error("Speech recognition is not supported in this browser.");
            return;
        }

        if (isRecording) {
            recognitionRef.current.stop();
            setIsRecording(false);
        } else {
            setIsRecording(true);
            toast.info("Listening... Speak now");
            recognitionRef.current.start();
        }
    };

    const speakText = (text: string) => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel(); // Stop any previous speech
            // Remove markdown-style formatting for speech
            const cleanText = text.replace(/[*#•]/g, "").replace(/\n+/g, ". ");
            const utterance = new SpeechSynthesisUtterance(cleanText);
            utterance.rate = 1.0;
            utterance.pitch = 1;
            window.speechSynthesis.speak(utterance);
        }
    };

    return (
        <Card className="h-full border-slate-200 shadow-md flex flex-col">
            <CardHeader className="border-b bg-slate-50/50">
                <div className="flex items-center gap-3">
                    <div className="bg-purple-100 p-2 rounded-lg">
                        <MessageSquare className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                        <CardTitle>VoxSurg Assistant</CardTitle>
                        <CardDescription>
                            Ask questions about the report or general medical inquiries
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-0 flex flex-col flex-1 min-h-[500px]">
                <Tabs
                    value={activeMode}
                    onValueChange={(v) => setActiveMode(v as "chat" | "voice")}
                    className="w-full h-full flex flex-col"
                >
                    <div className="px-6 py-4 border-b">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="chat" className="gap-2">
                                <MessageSquare className="w-4 h-4" />
                                Chat Mode
                            </TabsTrigger>
                            <TabsTrigger value="voice" className="gap-2">
                                <Mic className="w-4 h-4" />
                                Voice Mode
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="chat" className="flex-1 flex flex-col p-0 m-0 overflow-hidden">
                        {/* Messages Container */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                            {messages.map((message) => (
                                <div
                                    key={message.id}
                                    className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    {message.role === "assistant" && (
                                        <div className="bg-purple-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0 shadow-sm">
                                            <Bot className="w-4 h-4 text-white" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${message.role === "user"
                                                ? "bg-blue-600 text-white rounded-br-none"
                                                : "bg-white border border-gray-200 text-gray-800 rounded-bl-none"
                                            }`}
                                    >
                                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                                            {message.content}
                                        </p>
                                        {/* Timestamp with suppression to handle potential hydration mismatch slightly better if somehow leaked */}
                                        <p
                                            className={`text-[10px] mt-1 text-right opacity-70`}
                                            suppressHydrationWarning
                                        >
                                            {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                    {message.role === "user" && (
                                        <div className="bg-blue-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0 shadow-sm">
                                            <UserIcon className="w-4 h-4 text-white" />
                                        </div>
                                    )}
                                </div>
                            ))}
                            {isProcessing && (
                                <div className="flex gap-3">
                                    <div className="bg-purple-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">
                                        <Bot className="w-4 h-4 text-white" />
                                    </div>
                                    <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none p-4 shadow-sm">
                                        <div className="flex items-center gap-2">
                                            <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                                            <span className="text-sm text-gray-500 font-medium">
                                                Thinking...
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Chat Input */}
                        <div className="p-4 bg-white border-t">
                            <form onSubmit={handleTextSubmit} className="flex gap-2">
                                <Input
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    placeholder="Type your question..."
                                    className="flex-1"
                                    disabled={isProcessing}
                                />
                                <Button
                                    type="submit"
                                    size="icon"
                                    disabled={!inputText.trim() || isProcessing}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    <Send className="w-4 h-4" />
                                </Button>
                            </form>
                        </div>
                    </TabsContent>

                    <TabsContent value="voice" className="flex-1 flex flex-col p-0 m-0 overflow-hidden">
                        {/* Reuse messages from state */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/30">
                            {messages.map((message) => (
                                <div
                                    key={`voice-${message.id}`}
                                    className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"
                                        }`}
                                >
                                    {message.role === "assistant" && (
                                        <div className="bg-purple-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0 shadow-sm">
                                            <Bot className="w-4 h-4 text-white" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${message.role === "user"
                                                ? "bg-blue-600 text-white rounded-br-none"
                                                : "bg-white border border-gray-200 text-gray-800 rounded-bl-none"
                                            }`}
                                    >
                                        <p className="text-sm whitespace-pre-wrap leading-relaxed">
                                            {message.content}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Voice Controls */}
                        <div className="p-8 bg-white border-t flex flex-col items-center justify-center gap-6">
                            <Button
                                onClick={toggleRecording}
                                size="lg"
                                className={`w-24 h-24 rounded-full shadow-xl transition-all duration-300 ${isRecording
                                        ? "bg-red-500 hover:bg-red-600 animate-pulse ring-4 ring-red-200 scale-110"
                                        : "bg-gradient-to-br from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 hover:scale-105"
                                    }`}
                                disabled={isProcessing}
                            >
                                {isRecording ? (
                                    <MicOff className="w-10 h-10 text-white" />
                                ) : (
                                    <Mic className="w-10 h-10 text-white" />
                                )}
                            </Button>
                            <div className="text-center space-y-2">
                                <p className="text-lg font-medium text-slate-800">
                                    {isRecording
                                        ? "Listening..."
                                        : "Tap microphone to speak"}
                                </p>
                                <p className="text-sm text-slate-500 flex items-center gap-1 justify-center">
                                    <Volume2 className="w-3 h-3" />
                                    Responses will be spoken aloud
                                </p>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}
