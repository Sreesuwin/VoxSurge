import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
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

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function RagModel() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content:
        "Hello! I'm your AI assistant for pre-operative decision making. You can ask me questions via text or voice. How can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeMode, setActiveMode] = useState<"chat" | "voice">("chat");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        handleSendMessage(transcript);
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

    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 1500));

    // Mock AI response based on keywords
    let responseContent = "";
    const lowerText = text.toLowerCase();

    if (
      lowerText.includes("risk") ||
      lowerText.includes("surgery") ||
      lowerText.includes("procedure")
    ) {
      responseContent = `Based on the patient's medical history and current health status, I can provide the following pre-operative assessment:

**Risk Factors:**
• Cardiovascular: Low to moderate risk
• Respiratory: Within normal parameters
• Metabolic: Stable glucose levels

**Recommendations:**
1. Continue current medications up to surgery date
2. NPO (nothing by mouth) 8 hours before procedure
3. Consider prophylactic antibiotics
4. Monitor vital signs closely during procedure

**Anesthesia Considerations:**
• Patient is suitable for general anesthesia
• No contraindications identified
• Standard ASA classification applies

Would you like me to provide more specific information about any aspect?`;
    } else if (lowerText.includes("medication") || lowerText.includes("drug")) {
      responseContent = `Regarding pre-operative medication management:

**Continue:**
• Essential cardiac medications
• Thyroid medications
• Seizure medications
• Psychiatric medications

**Hold:**
• Anticoagulants (based on type and timing)
• Some diabetic medications
• NSAIDs (typically 3-7 days prior)

**Timing Adjustments:**
Morning medications can usually be taken with a small sip of water. Please specify the medication in question for precise guidance.`;
    } else if (
      lowerText.includes("complication") ||
      lowerText.includes("adverse")
    ) {
      responseContent = `Common pre-operative considerations for complications:

**Early Detection:**
• Monitor vital signs
• Watch for signs of infection
• Assess bleeding risk
• Evaluate thrombotic risk

**Prevention Strategies:**
• DVT prophylaxis
• Infection control protocols
• Airway management plan
• Fluid balance monitoring

**Patient-Specific Factors:**
Each patient requires individualized assessment. Would you like me to focus on a specific complication risk?`;
    } else {
      responseContent = `Thank you for your question. I can assist you with:

• Pre-operative risk assessments
• Medication management guidelines
• Anesthesia recommendations
• Complication prevention strategies
• Patient-specific surgical planning

Please feel free to ask about any specific aspect of pre-operative care, and I'll provide detailed, evidence-based guidance.`;
    }

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: responseContent,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsProcessing(false);

    // Speak response in voice mode
    if (activeMode === "voice") {
      speakText(responseContent);
    }
  };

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
      // Remove markdown-style formatting for speech
      const cleanText = text.replace(/[*#•]/g, "").replace(/\n+/g, ". ");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="bg-purple-100 p-2 rounded-lg">
            <MessageSquare className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <CardTitle>Pre-Operative Decision Support (RAG Model)</CardTitle>
            <CardDescription>
              AI-powered assistant for surgical planning and risk assessment
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs
          value={activeMode}
          onValueChange={(v) => setActiveMode(v as "chat" | "voice")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="chat" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              Chat Mode
            </TabsTrigger>
            <TabsTrigger value="voice" className="gap-2">
              <Mic className="w-4 h-4" />
              Voice Mode
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="space-y-4">
            {/* Messages Container */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 h-[500px] overflow-y-auto space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="bg-purple-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === "user"
                        ? "bg-blue-600 text-white"
                        : "bg-white border border-gray-200 text-gray-900"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </p>
                    <p
                      className={`text-xs mt-2 ${
                        message.role === "user"
                          ? "text-blue-100"
                          : "text-gray-500"
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                  {message.role === "user" && (
                    <div className="bg-blue-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">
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
                  <div className="bg-white border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                      <span className="text-sm text-gray-600">
                        Thinking...
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <form onSubmit={handleTextSubmit} className="flex gap-2">
              <Input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask about pre-operative procedures, risks, or recommendations..."
                className="flex-1"
                disabled={isProcessing}
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputText.trim() || isProcessing}
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="voice" className="space-y-4">
            {/* Messages Container - Same as chat */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 h-[500px] overflow-y-auto space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="bg-purple-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.role === "user"
                        ? "bg-blue-600 text-white"
                        : "bg-white border border-gray-200 text-gray-900"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">
                      {message.content}
                    </p>
                    <p
                      className={`text-xs mt-2 ${
                        message.role === "user"
                          ? "text-blue-100"
                          : "text-gray-500"
                      }`}
                    >
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                  {message.role === "user" && (
                    <div className="bg-blue-600 p-2 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">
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
                  <div className="bg-white border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                      <span className="text-sm text-gray-600">
                        Thinking...
                      </span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Voice Controls */}
            <div className="flex flex-col items-center gap-4">
              <Button
                onClick={toggleRecording}
                size="lg"
                className={`w-20 h-20 rounded-full ${
                  isRecording
                    ? "bg-red-600 hover:bg-red-700 animate-pulse"
                    : "bg-purple-600 hover:bg-purple-700"
                }`}
                disabled={isProcessing}
              >
                {isRecording ? (
                  <MicOff className="w-8 h-8" />
                ) : (
                  <Mic className="w-8 h-8" />
                )}
              </Button>
              <div className="text-center">
                <p className="text-sm text-gray-900">
                  {isRecording
                    ? "Listening... Click to stop"
                    : "Click to start voice input"}
                </p>
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 justify-center">
                  <Volume2 className="w-3 h-3" />
                  AI responses will be spoken aloud
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
