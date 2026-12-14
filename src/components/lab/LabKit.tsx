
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

export function ProcedurePanel({ topic, steps, active, done, children, headerRight }: {
    topic: string;
    headerRight?: ReactNode;
    steps: ReactNode[];
    active?: number;
    done?: boolean;
    children?: ReactNode;
}) {
    return (
        <aside style={{
            width: 'var(--proc-w, 18.5rem)', minWidth: 'var(--proc-w, 18.5rem)', height: '100%', boxSizing: 'border-box', overflowY: 'auto', background: 'white', display: 'flex', flexDirection: 'column',
            borderRight: '0.0625rem solid #e2e8f0', boxShadow: '0.25rem 0 0.625rem rgba(0,0,0,0.02)', fontFamily: FONT,
        }}>
            <div style={{ ...panelHeader, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1rem' }}>PROCEDURE{headerRight}</div>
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
                                {/* Only the current step is bold; key words in other steps stay plain until their turn. */}
                                <span className="proc-step" style={{
                                    fontSize: isActive ? '1.08rem' : '0.9rem', lineHeight: isActive ? 1.5 : 1.35,
                                    fontWeight: isActive ? 700 : 400, color: '#000000', paddingTop: '0.125rem',
                                }}>{step}</span>
                            </li>
                        );
                    })}
                </ol>
            </div>
            <style>{'.proc-step strong, .proc-step b { font-weight: inherit; }'}</style>
            {children && <div style={{ padding: '1rem' }}>{children}</div>}
        </aside>
    );
}

/** Right panel with the same header strip as the procedure panel. */
export function SidePanel({ title, children, headerTop }: { title: string; children: ReactNode; headerTop?: ReactNode }) {
    return (
        <aside style={{
            width: 'var(--side-w, 18.5rem)', minWidth: 'var(--side-w, 18.5rem)', boxSizing: 'border-box', background: 'white', display: 'flex', flexDirection: 'column',
            borderLeft: '0.0625rem solid #e2e8f0', boxShadow: '-0.25rem 0 0.625rem rgba(0,0,0,0.02)', fontFamily: FONT,
        }}>
            {headerTop
                ? <div style={{ ...panelHeader, padding: '0.6rem 0.75rem 0.75rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{headerTop}</div>
                    <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>{title}</div>
                </div>
                : <div style={panelHeader}>{title}</div>}
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>{children}</div>
        </aside>
    );
}

/** Top-left canvas button that hides or shows the procedure panel for a bigger working area. */
export function ProcedureToggle({ open, onToggle, inline }: { open: boolean; onToggle: () => void; inline?: boolean }) {
    return (
        <button type="button" onClick={onToggle} aria-pressed={!open}
            title={open ? 'Hide the procedure panel for a bigger working area' : 'Show the procedure panel'}
            style={{ ...toolBtn, ...(inline ? {} : { position: 'absolute' as const, top: '0.625rem', left: '0.625rem', zIndex: 60 }), flexShrink: 0, background: 'white', border: '0.0625rem solid #cbd5e1', color: '#334155', boxShadow: '0 0.125rem 0.25rem rgba(0,0,0,0.08)' }}>
            <svg {...icon}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" />{open ? <path d="m16 10-2 2 2 2" /> : <path d="m14 10 2 2-2 2" />}</svg>
            {open ? 'Hide procedure' : 'Show procedure'}
        </button>
    );
}

/** Top-right toolbar on the canvas, as in the template. */
export function CanvasToolbar({ children, inline }: { children: ReactNode; inline?: boolean }) {
    return (
        <div style={{ ...(inline ? { marginLeft: 'auto', flexShrink: 0 } : { position: 'absolute' as const, top: '0.625rem', right: '0.625rem' }), display: 'flex', gap: '0.5rem', alignItems: 'center', zIndex: 60 }}>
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
    const [hover, setHover] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    // The orange highlight follows the pointer (or keyboard focus); with neither, it marks the current activity.
    const lit = hover ?? current;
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
                onClick={() => { setOpen(o => !o); setHover(null); }}
                style={{ ...toolBtn, background: '#f97316', border: '0.0625rem solid #c2410c', color: 'white', boxShadow: '0 0.125rem 0.25rem rgba(0,0,0,0.12)' }}>
                <svg {...icon} width={17} height={17}>
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
                Activities
                <svg {...icon}><path d="m6 9 6 6 6-6" /></svg>
            </button>
            {open && (
                <div role="menu" onPointerLeave={() => setHover(null)} style={{
                    position: 'absolute', top: 'calc(100% + 0.25rem)', right: 0, minWidth: '13rem', background: 'white',
                    borderRadius: '0.5rem', padding: '0.25rem', zIndex: 1200, fontFamily: FONT,
                    boxShadow: '0 0.375rem 1rem rgba(0,0,0,0.08), 0 0.1875rem 0.375rem -0.25rem rgba(0,0,0,0.12)',
                }}>
                    {items.map((it, i) => (
                        <button key={it.id} type="button" role="menuitem"
                            onClick={() => { onSelect(it.id); setOpen(false); setHover(null); }}
                            onPointerEnter={() => setHover(it.id)} onFocus={() => setHover(it.id)} onBlur={() => setHover(null)}
                            aria-current={it.id === current ? 'true' : undefined}
                            style={{
                                width: '100%', textAlign: 'left', border: 'none', borderRadius: '0.25rem', cursor: 'pointer',
                                padding: '0.3125rem 0.75rem', fontSize: '0.875rem', lineHeight: 1.57, fontFamily: FONT,
                                display: 'flex', gap: '0.5rem', alignItems: 'center',
                                background: it.id === lit ? '#fff7ed' : 'transparent',
                                color: it.id === lit ? '#f97316' : 'rgba(0,0,0,0.88)',
                                fontWeight: it.id === lit ? 600 : 400,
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

/** Round chevron that hides (‹) or shows (›) the procedure panel. */
export function PanelChevron({ open, onToggle }: { open: boolean; onToggle: () => void }) {
    return (
        <button type="button" onClick={onToggle} aria-label={open ? 'Hide procedure' : 'Show procedure'} title={open ? 'Hide procedure' : 'Show procedure'}
            style={{
                width: '2rem', height: '2rem', flexShrink: 0, borderRadius: '0.5rem', border: '0.0625rem solid #e2e8f0', background: 'white',
                color: '#334155', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                boxShadow: '0 0.0625rem 0.125rem rgba(0,0,0,0.06)',
            }}>
            <svg {...icon} width={18} height={18}>{open ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}</svg>
        </button>
    );
}

/**
 * Top-left dropdown for choosing the shape (styled like the "Construction Instruments" button):
 * shows the current shape; opens a scrollable list of the activity's shapes.
 */
export function ShapePicker({ items, current, onSelect }: { items: { id: string; name: string }[]; current: string; onSelect: (id: string) => void }) {
    const [open, setOpen] = useState(false);
    const [hover, setHover] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!open) return;
        const close = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', close);
        document.addEventListener('keydown', esc);
        return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
    }, [open]);
    const cur = items.find(i => i.id === current) ?? items[0];
    const lit = hover ?? current;
    return (
        <div ref={ref} style={{ position: 'relative' }}>
            <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => { setOpen(o => !o); setHover(null); }}
                style={{ ...toolBtn, height: '2.25rem', background: 'white', border: '0.0625rem solid #cbd5e1', color: '#0f172a', boxShadow: '0 0.125rem 0.25rem rgba(0,0,0,0.06)', fontWeight: 600, fontSize: '0.9rem' }}>
                <svg {...icon} width={17} height={17}><circle cx="12" cy="12" r="9" /><path d="M12 3v9l6 4" /></svg>
                {cur.name}
                <svg {...icon}>{open ? <path d="m18 15-6-6-6 6" /> : <path d="m6 9 6 6 6-6" />}</svg>
            </button>
            {open && (
                <div role="listbox" onPointerLeave={() => setHover(null)} style={{
                    position: 'absolute', top: 'calc(100% + 0.25rem)', left: 0, minWidth: '100%', width: 'max-content', maxHeight: '15rem', overflowY: 'auto',
                    background: 'white', borderRadius: '0.5rem', padding: '0.25rem', zIndex: 1200, fontFamily: FONT,
                    boxShadow: '0 0.375rem 1rem rgba(0,0,0,0.1), 0 0.1875rem 0.375rem -0.25rem rgba(0,0,0,0.12)', border: '0.0625rem solid #e2e8f0',
                }}>
                    {items.map(it => (
                        <button key={it.id} type="button" role="option" aria-selected={it.id === current}
                            onClick={() => { onSelect(it.id); setOpen(false); setHover(null); }}
                            onPointerEnter={() => setHover(it.id)} onFocus={() => setHover(it.id)} onBlur={() => setHover(null)}
                            style={{
                                width: '100%', textAlign: 'left', border: 'none', borderRadius: '0.25rem', cursor: 'pointer', display: 'block',
                                padding: '0.4rem 0.75rem', fontSize: '0.9rem', fontFamily: FONT, whiteSpace: 'nowrap',
                                background: it.id === lit ? '#fff7ed' : 'transparent', color: it.id === lit ? '#f97316' : 'rgba(0,0,0,0.88)', fontWeight: it.id === lit ? 600 : 400,
                            }}>{it.name}</button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** One labelled slider row for the slider card (no value shown: learners measure instead). */
export function SliderRow({ label, min, max, step, value, onChange }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
    return (
        <label style={{ display: 'grid', gridTemplateColumns: '5.5rem minmax(0, 1fr)', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#334155', fontFamily: FONT }}>{label}</span>
            <input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))}
                style={{ width: '100%', minWidth: 0, margin: 0, accentColor: '#f97316' }} />
        </label>
    );
}

/** White card that groups a shape's sliders (sits under the Reset button). */
export function SliderCard({ children }: { children: ReactNode }) {
    return (
        <div style={{
            width: '14rem', boxSizing: 'border-box', background: 'rgba(255,255,255,0.96)', borderRadius: '0.625rem', padding: '0.45rem 0.7rem',
            border: '0.0625rem solid #e2e8f0', boxShadow: '0 0.25rem 0.75rem rgba(15,23,42,0.08)', display: 'flex', flexDirection: 'column', gap: '0.3rem',
        }}>{children}</div>
    );
}
