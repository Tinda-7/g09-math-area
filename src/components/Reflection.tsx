import { useState, useEffect } from 'react';
import { CommonProps } from '../types';

function Reflection({ markDone, activityMenu }: CommonProps) {
    const [reflection, setReflection] = useState('');
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        if (submitted) {
            markDone('reflection');
        }
    }, [submitted, markDone]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (reflection.trim()) {
            setSubmitted(true);
        }
    };

    return (
        <div className="flex-1 overflow-auto" style={{ background: '#fffdf5' }}>
        <div className="flex justify-end p-2.5">{activityMenu}</div>
        <div className="max-w-3xl mx-auto pb-10 px-6">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Self-Reflection</h2>
                <p className="text-slate-500 text-lg">Thinking about your learning process</p>
            </div>

            {!submitted ? (
                <div className="bg-white rounded-lg p-8 border border-slate-200 shadow-sm transition-all duration-300">
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-slate-700 font-bold mb-3">
                                What were the most challenging parts of calculating surface area, and how did you overcome them?
                            </label>
                            <textarea
                                value={reflection}
                                onChange={(e) => setReflection(e.target.value)}
                                className="w-full h-48 p-4 rounded-lg bg-slate-50 border border-slate-200 focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all outline-none text-slate-700 leading-relaxed"
                                placeholder="Write your reflection here..."
                                required
                            />
                        </div>

                        <div className="bg-teal-50 rounded-lg p-4 border border-teal-100 mb-6">
                            <p className="text-sm text-teal-800 flex gap-2">
                                <span className="font-bold">✨ Tip:</span>
                                Your reflection helps you consolidate what you've learned and identify areas for further practice.
                            </p>
                        </div>

                        <button
                            type="submit"
                            className="w-full py-4 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 transition-all active:scale-[0.98] shadow-lg"
                        >
                            Submit Reflection
                        </button>
                    </form>
                </div>
            ) : (
                <div className="bg-white rounded-lg p-12 border border-slate-200 shadow-sm text-center animate-in fade-in zoom-in duration-500">
                    <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center text-4xl mx-auto mb-6">
                        ✓
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 mb-4">Reflection Submitted!</h3>
                    <p className="text-slate-500 mb-8 max-w-sm mx-auto">
                        Thank you for sharing your thoughts. You have completed all sections of the Surface Area Virtual Lab.
                    </p>
                    <div className="p-6 bg-slate-50 rounded-lg border border-slate-100 text-left">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Your Thoughts:</p>
                        <p className="text-slate-600 italic">"{reflection}"</p>
                    </div>
                </div>
            )}
        </div>
        </div>
    );
}

export default Reflection;
