import React, { useState } from 'react';

export type PdfExportMode = 'individual' | 'group';

export interface PdfExportDetails {
    name: string;
    grade: string;
    assessmentNumber: string;
    groupName: string;
    groupGrade: string;
    memberCount: number | '';
    memberList: string;
}

interface PdfExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    onExport: (mode: PdfExportMode, details: PdfExportDetails) => void;
    error: string;
}

export default function PdfExportModal({ isOpen, onClose, onExport, error }: PdfExportModalProps) {
    const [mode, setMode] = useState<PdfExportMode>('individual');
    const [details, setDetails] = useState<PdfExportDetails>({
        name: '',
        grade: '',
        assessmentNumber: '',
        groupName: '',
        groupGrade: '',
        memberCount: '',
        memberList: ''
    });

    if (!isOpen) return null;

    const handleExport = () => {
        onExport(mode, details);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white p-6 shadow-xl w-[400px]">
                <h2 className="text-xl font-bold text-slate-800 mb-4">Export to PDF</h2>
                
                {error && (
                    <div className="mb-4 p-3 bg-red-50 text-red-600 text-sm border border-red-200">
                        {error}
                    </div>
                )}

                <div className="flex gap-4 mb-6">
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                        <input type="radio" checked={mode === 'individual'} onChange={() => setMode('individual')} />
                        Individual
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                        <input type="radio" checked={mode === 'group'} onChange={() => setMode('group')} />
                        Group
                    </label>
                </div>

                <div className="space-y-4">
                    {mode === 'individual' ? (
                        <>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Student Name</label>
                                <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.name} onChange={e => setDetails({...details, name: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Grade/Class</label>
                                <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.grade} onChange={e => setDetails({...details, grade: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Assessment Number (10 chars)</label>
                                <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.assessmentNumber} onChange={e => setDetails({...details, assessmentNumber: e.target.value})} maxLength={10} />
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Group Name</label>
                                <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.groupName} onChange={e => setDetails({...details, groupName: e.target.value})} />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Group Grade</label>
                                <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.groupGrade} onChange={e => setDetails({...details, groupGrade: e.target.value})} />
                            </div>
                            <div className="flex gap-3">
                                <div className="w-1/3">
                                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Count</label>
                                    <input type="number" min="1" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.memberCount} onChange={e => setDetails({...details, memberCount: parseInt(e.target.value) || ''})} />
                                </div>
                                <div className="w-2/3">
                                    <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Members (comma separated)</label>
                                    <input type="text" className="w-full border border-slate-300 p-2 text-sm focus:outline-none focus:border-blue-500" value={details.memberList} onChange={e => setDetails({...details, memberList: e.target.value})} placeholder="Alice, Bob..." />
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="flex justify-end gap-3 mt-8">
                    <button onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">Cancel</button>
                    <button onClick={handleExport} className="px-4 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors">Generate PDF</button>
                </div>
            </div>
        </div>
    );
}
