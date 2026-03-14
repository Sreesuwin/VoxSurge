'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Mic, Send, Volume2, VolumeX, Bot, User } from 'lucide-react';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

export default function VoiceAssistant() {
    const [messages, setMessages] = useState<Message[]>([
        { role: 'assistant', content: 'Hello, Doctor. I have analyzed the report. What would you like to know?' }
    ]);
    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(true);
    const [loading, setLoading] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        // Scroll to bottom
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        // Initialize Speech Recognition
        if (typeof window !== 'undefined') {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            if (SpeechRecognition) {
                recognitionRef.current = new SpeechRecognition();
                recognitionRef.current.continuous = false;
                recognitionRef.current.lang = 'en-US';
                recognitionRef.current.interimResults = false;

                recognitionRef.current.onresult = (event: any) => {
                    const transcript = event.results[0][0].transcript;
                    setInput(transcript);
                    handleSend(transcript);
                };

                recognitionRef.current.onend = () => {
                    setIsListening(false);
                };
            }
        }
    }, []);

    const toggleListening = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        } else {
            recognitionRef.current?.start();
            setIsListening(true);
        }
    };

    const speakText = (text: string) => {
        if (!isSpeaking) return;

        // Cancel current speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        // utterance.voice = ... (could select a better voice if available)
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    };

    const handleSend = async (textToSend: string = input) => {
        if (!textToSend.trim()) return;

        // Add User Message
        const newMessages = [...messages, { role: 'user', content: textToSend } as Message];
        setMessages(newMessages);
        setInput('');
        setLoading(true);

        try {
            // Call API
            const res = await fetch('http://localhost:8000/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ question: textToSend, history: [] })
            });

            const data = await res.json();
            const botResponse = data.answer || "I'm sorry, I couldn't process that.";

            setMessages([...newMessages, { role: 'assistant', content: botResponse }]);
            speakText(botResponse);

        } catch (error) {
            console.error(error);
            setMessages([...newMessages, { role: 'assistant', content: "Error connecting to the assistant." }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden border border-slate-700/50">

            <div className="p-4 bg-slate-800/80 border-b border-slate-700 flex justify-between items-center">
                <h3 className="font-bold text-slate-200 flex items-center gap-2">
                    <Bot className="text-teal-400" /> Surgical Assistant
                </h3>
                <button
                    onClick={() => setIsSpeaking(!isSpeaking)}
                    className={`p-2 rounded-full hover:bg-slate-700 ${isSpeaking ? 'text-teal-400' : 'text-slate-500'}`}
                >
                    {isSpeaking ? <Volume2 size={20} /> : <VolumeX size={20} />}
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-900/40">
                {messages.map((msg, idx) => (
                    <div
                        key={idx}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] p-3 rounded-2xl text-sm leading-relaxed shadow-sm
                ${msg.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-tr-none'
                                    : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700'}
              `}
                        >
                            {msg.content}
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-700">
                            <span className="flex gap-1">
                                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce"></span>
                                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-75"></span>
                                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce delay-150"></span>
                            </span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-slate-800/80 border-t border-slate-700 flex gap-2">
                <button
                    onClick={toggleListening}
                    className={`p-3 rounded-full transition-all ${isListening
                            ? 'bg-red-500/20 text-red-500 animate-pulse ring-2 ring-red-500/50'
                            : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                        }`}
                >
                    <Mic size={20} />
                </button>

                <input
                    className="flex-1 bg-slate-900 border border-slate-600 rounded-full px-4 text-sm text-white focus:ring-2 focus:ring-teal-500 outline-none"
                    placeholder="Ask a question..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                />

                <button
                    onClick={() => handleSend()}
                    disabled={!input.trim() || loading}
                    className="p-3 bg-teal-600 text-white rounded-full hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                    <Send size={20} />
                </button>
            </div>

        </div>
    );
}
