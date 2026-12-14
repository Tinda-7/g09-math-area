import { useEffect, useRef, useState } from 'react';
import CalcEX from './CalcEX';
import CalcMS from './CalcMS';

type Model = 'EX' | 'MS';
const MODELS: { id: Model; name: string; note: string; swatch: string }[] = [
    { id: 'EX', name: 'fx-82EX', note: 'black, natural display', swatch: 'linear-gradient(#3a3b3e,#141416)' },
    { id: 'MS', name: 'fx-82MS', note: 'navy, two-line display', swatch: 'linear-gradient(#4a4d68,#2b2d42)' },
];

/** Button for the calculation panel: choose a calculator model, and it pops up. */
export default function CalculatorLauncher({ disabled }: { onUse?: (value: string) => void; disabled?: boolean }) {
    const [open, setOpen] = useState<Model | null>(null);
    const [choosing, setChoosing] = useState(false);
    const boxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!choosing) return;
        const off = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setChoosing(false); };
        window.addEventListener('pointerdown', off);
        return () => window.removeEventListener('pointerdown', off);
    }, [choosing]);

    return (
        <div ref={boxRef} style={{ position: 'relative', marginBottom: 10 }}>
            <button type="button" onClick={() => (open ? setOpen(null) : setChoosing(c => !c))} disabled={disabled}
                aria-haspopup="menu" aria-expanded={choosing}
                style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: 0, borderRadius: 8,
                    padding: '9px 12px', fontWeight: 700, fontSize: 14, color: 'white', background: open || choosing ? '#0f172a' : '#334155',
                    cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.5 : 1,
                }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <rect x="4" y="2" width="16" height="20" rx="2" /><rect x="7" y="5" width="10" height="4" rx="1" />
                    <path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01" />
                </svg>
                {open ? 'Hide calculator' : 'Calculator'}
                {!open && <span style={{ fontSize: 10, marginLeft: 2 }}>{choosing ? '▲' : '▼'}</span>}
            </button>
            {choosing && (
                <div role="menu" style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(100% + 6px)', zIndex: 50, background: 'white', borderRadius: 10, boxShadow: '0 10px 30px rgba(15,23,42,.25)', border: '1px solid #e2e8f0', padding: 6 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', padding: '2px 6px 6px' }}>Choose a calculator</div>
                    {MODELS.map(m => (
                        <button key={m.id} type="button" role="menuitem" onClick={() => { setOpen(m.id); setChoosing(false); }}
                            style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, border: 0, background: 'transparent', borderRadius: 8, padding: '7px 8px', cursor: 'pointer', textAlign: 'left' }}
                            onMouseEnter={e => (e.currentTarget.style.background = '#fff7ed')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                            <span style={{ width: 18, height: 28, borderRadius: 4, background: m.swatch, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.4)', position: 'relative', flex: 'none' }}>
                                <span style={{ position: 'absolute', left: 3, right: 3, top: 4, height: 6, borderRadius: 1, background: m.id === 'EX' ? '#a3a88f' : '#e9ebe6' }} />
                            </span>
                            <span>
                                <span style={{ display: 'block', fontWeight: 800, fontSize: 13, color: '#0f172a' }}>{m.name}</span>
                                <span style={{ display: 'block', fontSize: 11, color: '#64748b' }}>{m.note}</span>
                            </span>
                        </button>
                    ))}
                </div>
            )}
            {open === 'EX' && <CalcEX onClose={() => setOpen(null)} />}
            {open === 'MS' && <CalcMS onClose={() => setOpen(null)} />}
        </div>
    );
}
