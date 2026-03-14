'use client';

import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';

interface UploadAreaProps {
    onAnalyze: (file: File | null, text: string) => void;
    isLoading: boolean;
}

export default function UploadArea({ onAnalyze, isLoading }: UploadAreaProps) {
    const [dragActive, setDragActive] = useState(false);
    const [file, setFile] = useState<File | null>(null);
    const [text, setText] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            setFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleAnalyze = () => {
        if (file || text.trim()) {
            onAnalyze(file, text);
        }
    };

    return (
        <div className="glass-panel rounded-2xl p-6 w-full max-w-2xl mx-auto mt-10 transition-all">
            <h2 className="text-2xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-teal-400 bg-clip-text text-transparent">
                Presurgical Analysis
            </h2>

            {/* File Drop */}
            <div
                className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl transition-colors cursor-pointer
          ${dragActive ? 'border-primary bg-primary/10' : 'border-slate-700 hover:border-slate-500'}
          ${file ? 'bg-slate-800/50' : ''}
        `}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
            >
                <input
                    ref={inputRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.txt"
                    onChange={handleChange}
                />

                {file ? (
                    <div className="flex items-center gap-3 text-sky-400">
                        <FileText size={40} />
                        <span className="font-medium text-lg">{file.name}</span>
                    </div>
                ) : (
                    <div className="text-center text-slate-400">
                        <UploadCloud size={48} className="mx-auto mb-2 text-slate-500" />
                        <p className="font-medium">Click to upload or drag & drop</p>
                        <p className="text-sm">PDF or TXT Lab Reports</p>
                    </div>
                )}
            </div>

            <div className="mt-4 text-center text-sm text-slate-500">- OR -</div>

            {/* Text Area */}
            <textarea
                className="w-full mt-4 bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-sm focus:ring-2 focus:ring-primary outline-none transition-all"
                placeholder="Paste report text here..."
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
            />

            {/* Action Button */}
            <button
                onClick={handleAnalyze}
                disabled={isLoading || (!file && !text)}
                className={`w-full mt-6 py-3 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all
          ${isLoading || (!file && !text) ? 'bg-slate-700 cursor-not-allowed text-slate-400' : 'bg-gradient-to-r from-blue-600 to-teal-600 hover:shadow-lg hover:shadow-blue-500/20 active:scale-[0.98]'}
        `}
            >
                {isLoading ? (
                    <>
                        <Loader2 className="animate-spin" /> Analyzing...
                    </>
                ) : (
                    'Analyze Report'
                )}
            </button>
        </div>
    );
}
