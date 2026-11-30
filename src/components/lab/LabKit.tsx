
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PX_PER_CM } from '../instruments/geometry';

const FONT = 'Roboto, Arial, sans-serif';


const MINOR = PX_PER_CM / 2;
const MAJOR = MINOR * 4;
export const PAPER: CSSProperties = {
    backgroundColor: '#fffdf5',
    backgroundImage: [
        'linear-gradient(#d7e3f2 1px, transparent 1px)',
        'linear-gradient(90deg, #d7e3f2 1px, transparent 1px)',
        'linear-gradient(#edf3fb 1px, transparent 1px)',
        'linear-gradient(90deg, #edf3fb 1px, transparent 1px)',
    ].join(','),
    backgroundSize: `${MAJOR}px ${MAJOR}px, ${MAJOR}px ${MAJOR}px, ${MINOR}px ${MINOR}px, ${MINOR}px ${MINOR}px`,
};

const panelHeader: CSSProperties = {
    background: '#f8fafc',
    padding: '1rem',
    borderBottom: '0.0625rem solid #e2e8f0',
    fontWeight: 700,
    color: '#0f172a',
    fontSize: '1.1rem',
    fontFamily: FONT,
};

export function ProcedurePanel({ topic, steps, active, done, children }: {
    topic: string;
    steps: ReactNode[];
    active?: number;
    done?: boolean;
    children?: ReactNode;
}) {
    return (
        <aside style={{
            width: '18.5rem', minWidth: '18.5rem', background: 'white', display: 'flex', flexDirection: 'column',
            borderRight: '0.0625rem solid #e2e8f0', boxShadow: '0.25rem 0 0.625rem rgba(0,0,0,0.02)', fontFamily: FONT,
        }}>
            <div style={panelHeader}>PROCEDURE</div>
            <div style={{ borderBottom: '0.0625rem solid #f1f5f9' }}>
                <div style={{ padding: '0.75rem 1rem', background: done ? '#f0fdf4' : '#fff7ed', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {done
                        ? <span style={{ width: '1rem', height: '1rem', borderRadius: '50%', background: '#16a34a', color: 'white', fontSize: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</span>
                        : <span style={{ width: '1rem', height: '1rem', borderRadius: '50%', border: '0.125rem solid #f97316' }} />}
                    <span style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.95rem' }}>{topic}</span>
                </div>
                <ol style={{ listStyle: 'none', margin: 0, padding: '1rem' }}>
                    {steps.map((step, i) => {
                        const isActive = i === active && !done;
                        const isPast = done || (active !== undefined && i < active);
                        return (
                            <li key={i} style={{ display: 'flex', gap: '0.625rem', position: 'relative', paddingBottom: i < steps.length - 1 ? '0.875rem' : 0 }}>
                                {/* connector line, like antd's vertical Steps */}
                                {i < steps.length - 1 && (
                                    <span style={{ position: 'absolute', left: '0.6875rem', top: '1.625rem', bottom: '0.125rem', width: '0.0625rem', background: isPast ? '#f97316' : '#e2e8f0' }} />
                                )}
                                <span style={{
                                    flexShrink: 0, width: '1.5rem', height: '1.5rem', borderRadius: '50%', fontSize: '0.75rem',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    background: isActive ? '#f97316' : 'white',
                                    color: isActive ? 'white' : isPast ? '#f97316' : '#64748b',
                                    border: `0.0625rem solid ${isActive || isPast ? '#f97316' : '#cbd5e1'}`,
                                }}>{isPast && !isActive ? '✓' : i + 1}</span>
                                <span style={{
                                    fontSize: isActive ? '1.08rem' : '0.9rem', lineHeight: isActive ? 1.5 : 1.35,
                                    fontWeight: isActive ? 700 : 400, color: '#000000', paddingTop: '0.125rem',
                                }}>{step}</span>
                            </li>
                        );
                    })}
                </ol>
            </div>
            {children && <div style={{ padding: '1rem' }}>{children}</div>}
        </aside>
    );
}

/** Right panel with the same header strip as the procedure panel. */
export function SidePanel({ title, children }: { title: string; children: ReactNode }) {
    return (
        <aside style={{
            width: '18.5rem', minWidth: '18.5rem', background: 'white', display: 'flex', flexDirection: 'column',
            borderLeft: '0.0625rem solid #e2e8f0', boxShadow: '-0.25rem 0 0.625rem rgba(0,0,0,0.02)', fontFamily: FONT,
        }}>
            <div style={panelHeader}>{title}</div>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>{children}</div>
        </aside>
    );
}

/** Top-right toolbar on the canvas, as in the template. */
export function CanvasToolbar({ children }: { children: ReactNode }) {
    return (
        <div style={{ position: 'absolute', top: '0.625rem', right: '0.625rem', display: 'flex', gap: '0.5rem', alignItems: 'center', zIndex: 60 }}>
            {children}
        </div>
    );
}

const toolBtn: CSSProperties = {
    height: '2rem', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.8333rem', fontFamily: FONT, display: 'flex', alignItems: 'center',
    justifyContent: 'center', gap: '0.375rem', whiteSpace: 'nowrap',
};

const icon = { width: 15, height: 15, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

/** Red Reset button (template style): puts the instruments and solids back. */
export function ResetButton({ onClick }: { onClick: () => void }) {
    return (
        <button type="button" onClick={onClick} title="Reset the instruments to where they started"
            style={{ ...toolBtn, background: '#fee2e2', border: '0.0625rem solid #fca5a5', color: '#991b1b' }}>
            <svg {...icon}><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
            Reset
        </button>
    );
}

/** Orange Activities button with its menu (template: gear + "Activities" + chevron). */
export function ActivityMenu({ items, current, completed, onSelect }: {
    items: { id: string; name: string }[];
    current: string;
    completed: string[];
    onSelect: (id: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const close = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
    }, [open]);

    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <button type="button" aria-label="Choose activity" aria-haspopup="menu" aria-expanded={open}
                onClick={() => setOpen(o => !o)}
                style={{ ...toolBtn, background: '#f97316', border: '0.0625rem solid #c2410c', color: 'white', boxShadow: '0 0.125rem 0.25rem rgba(0,0,0,0.12)' }}>
                <svg {...icon} width={17} height={17}>
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
                Activities
                <svg {...icon}><path d="m6 9 6 6 6-6" /></svg>
            </button>
            {open && (
                <div role="menu" style={{
                    position: 'absolute', top: 'calc(100% + 0.25rem)', right: 0, minWidth: '13rem', background: 'white',
                    borderRadius: '0.5rem', padding: '0.25rem', zIndex: 1200, fontFamily: FONT,
                    boxShadow: '0 0.375rem 1rem rgba(0,0,0,0.08), 0 0.1875rem 0.375rem -0.25rem rgba(0,0,0,0.12)',
                }}>
                    {items.map((it, i) => (
                        <button key={it.id} type="button" role="menuitem"
                            onClick={() => { onSelect(it.id); setOpen(false); }}
                            style={{
                                width: '100%', textAlign: 'left', border: 'none', borderRadius: '0.25rem', cursor: 'pointer',
                                padding: '0.3125rem 0.75rem', fontSize: '0.875rem', lineHeight: 1.57, fontFamily: FONT,
                                display: 'flex', gap: '0.5rem', alignItems: 'center',
                                background: it.id === current ? '#fff7ed' : 'transparent',
                                color: it.id === current ? '#f97316' : 'rgba(0,0,0,0.88)',
                                fontWeight: it.id === current ? 600 : 400,
                            }}>
                            <span style={{ flex: 1 }}>{i + 1}. {it.name}</span>
                            {completed.includes(it.id) && <span style={{ color: '#16a34a' }}>✓</span>}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** A typed measurement within `tol` of the true length (the same tolerance Verify uses). */
export const near = (input: string, actual: number, tol: number) =>
    input.trim() !== '' && !Number.isNaN(Number(input)) && Math.abs(Number(input) - actual) <= tol;

/** Measurement box: turns green once the value matches. No red, so learners measure instead of guessing. */
export const measureClass = (ok: boolean) =>
    `w-full rounded-lg px-4 py-3 text-sm focus:outline-none transition-colors border ${ok
        ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold'
        : 'bg-white border-slate-300 focus:border-orange-500'}`;

/** Green tick after a measurement label once it matches. */
export const Tick = ({ ok }: { ok: boolean }) => (ok ? <span className="text-emerald-600 ml-1">✓</span> : null);
