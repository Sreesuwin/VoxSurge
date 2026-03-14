'use client';

import React, { useState } from 'react';
import { FileText, User, Activity, AlertCircle, Download, PieChart as PieChartIcon } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

/* Types matching API */
interface TestResult {
    name: string;
    value: string;
    normal_range: string;
    flag: string;
}

interface StructuredReport {
    report_type: string;
    study: string;
    tests: TestResult[];
    findings: string[];
    impressions: string[];
}

export interface AnalysisData {
    structured_data: StructuredReport;
    patient_explanation: string;
    clinician_summary: string;
}

interface ReportViewProps {
    data: AnalysisData;
}

export default function ReportView({ data }: ReportViewProps) {
    const [activeTab, setActiveTab] = useState<'summary' | 'details' | 'patient'>('summary');
    const { structured_data, clinician_summary, patient_explanation } = data;

    // Prepare Chart Data
    const flags = structured_data.tests.reduce(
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

    const chartData = [
        { name: 'Normal', value: flags.normal, color: '#10b981' },   // Emerald 500
        { name: 'High', value: flags.high, color: '#f59e0b' },       // Amber 500
        { name: 'Low', value: flags.low, color: '#3b82f6' },         // Blue 500
        { name: 'Critical', value: flags.critical, color: '#ef4444' } // Red 500
    ].filter(d => d.value > 0);

    const handleDownload = async () => {
        try {
            const response = await fetch('http://localhost:8000/download-report', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });

            if (!response.ok) throw new Error('Network response was not ok');

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `VoxSurg_Report_${new Date().toISOString().split('T')[0]}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (e) {
            console.error(e);
            alert('Failed to download report');
        }
    };

    return (
        <div className="w-full h-full flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-500">

            {/* Header Actions */}
            <div className="flex justify-between items-center">
                {/* Tabs */}
                <div className="flex gap-2 p-1 bg-slate-900/50 rounded-xl w-fit">
                    {['summary', 'details', 'patient'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab as any)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize
                ${activeTab === tab
                                    ? 'bg-gradient-to-r from-teal-600 to-blue-600 text-white shadow-lg shadow-teal-900/20'
                                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                                }
              `}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Action Buttons */}
                <button
                    onClick={handleDownload}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-teal-400 hover:text-teal-300 font-medium transition-colors border border-slate-700"
                >
                    <Download size={18} /> Download PDF
                </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 glass-panel rounded-2xl p-6 overflow-y-auto">

                {/* CLINICIAN SUMMARY */}
                {activeTab === 'summary' && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 space-y-4">
                            <h3 className="flex items-center gap-2 text-xl font-bold text-teal-400">
                                <Activity /> Clinician Summary
                            </h3>
                            <div className="prose prose-invert max-w-none text-slate-300 whitespace-pre-line leading-relaxed text-lg">
                                {clinician_summary}
                            </div>
                        </div>

                        {/* Viz Panel */}
                        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
                            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-400 mb-4 uppercase tracking-wider">
                                <PieChartIcon size={16} /> Findings Overview
                            </h4>
                            <div className="h-[200px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={chartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {chartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                                            itemStyle={{ color: '#fff' }}
                                        />
                                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="mt-2 text-center">
                                <div className="text-3xl font-bold text-white">
                                    {structured_data.tests.length}
                                </div>
                                <div className="text-xs text-slate-500 uppercase font-bold">Total Tests</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* DETAILED DATA */}
                {activeTab === 'details' && (
                    <div className="space-y-6">
                        <h3 className="flex items-center gap-2 text-xl font-bold text-blue-400">
                            <FileText /> Structured Data
                        </h3>

                        {structured_data.tests.length > 0 && (
                            <div className="overflow-x-auto rounded-xl border border-slate-700 shadow-xl shadow-black/20">
                                <table className="w-full text-sm text-left text-slate-300">
                                    <thead className="text-xs text-slate-400 uppercase bg-slate-800">
                                        <tr>
                                            <th className="px-6 py-4 font-bold tracking-wider">Test Name</th>
                                            <th className="px-6 py-4 font-bold tracking-wider">Value</th>
                                            <th className="px-6 py-4 font-bold tracking-wider">Ref Range</th>
                                            <th className="px-6 py-4 font-bold tracking-wider">Flag</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-700">
                                        {structured_data.tests.map((test, i) => (
                                            <tr key={i} className="bg-slate-900/40 hover:bg-slate-800/60 transition-colors">
                                                <td className="px-6 py-4 font-medium text-white">{test.name}</td>
                                                <td className="px-6 py-4">{test.value}</td>
                                                <td className="px-6 py-4 text-slate-500 font-mono">{test.normal_range}</td>
                                                <td className="px-6 py-4">
                                                    {test.flag && ['high', 'low', 'critical'].includes(test.flag.toLowerCase()) ? (
                                                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                              ${test.flag.toLowerCase() === 'critical' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : ''}
                              ${test.flag.toLowerCase() === 'high' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : ''}
                              ${test.flag.toLowerCase() === 'low' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : ''}
                            `}>
                                                            {test.flag}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-600 font-medium px-2">—</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {(structured_data.findings.length > 0 || structured_data.impressions.length > 0) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                                {structured_data.findings.length > 0 && (
                                    <div className="bg-slate-800/30 p-6 rounded-xl border border-slate-700">
                                        <h4 className="font-bold text-slate-200 mb-3 text-lg">Detailed Findings</h4>
                                        <ul className="space-y-2">
                                            {structured_data.findings.map((f, i) => (
                                                <li key={i} className="flex gap-2 text-slate-400">
                                                    <span className="text-slate-600 mt-1.5">•</span>
                                                    <span>{f}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                                {structured_data.impressions.length > 0 && (
                                    <div className="bg-teal-900/10 p-6 rounded-xl border border-teal-500/20">
                                        <h4 className="font-bold text-teal-300 mb-3 text-lg">Impressions</h4>
                                        <ul className="space-y-2">
                                            {structured_data.impressions.map((f, i) => (
                                                <li key={i} className="flex gap-2 text-slate-300">
                                                    <span className="text-teal-500/50 mt-1.5">•</span>
                                                    <span>{f}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* PATIENT VIEW */}
                {activeTab === 'patient' && (
                    <div className="space-y-6">
                        <h3 className="flex items-center gap-2 text-xl font-bold text-indigo-400">
                            <User /> Patient Explanation
                        </h3>
                        <div className="p-6 bg-gradient-to-br from-indigo-900/20 to-slate-900 rounded-2xl border border-indigo-500/20 text-indigo-100 whitespace-pre-line leading-relaxed text-lg shadow-inner">
                            {patient_explanation}
                        </div>
                        <div className="flex items-start gap-3 text-amber-500 text-sm bg-amber-900/10 p-4 rounded-lg border border-amber-500/10">
                            <AlertCircle size={20} className="shrink-0 mt-0.5" />
                            <span>
                                <strong>Important Disclaimer:</strong> This report is generated by an artificial intelligence system for informational purposes only. It is not a substitute for professional medical advice, diagnosis, or treatment. Always discuss these results with your healthcare provider.
                            </span>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
