import { Fragment, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import SolidNet, { SphereView, UnfoldControl, defaultView, useUnfold, type View } from '../visualizations/SolidNet';
import RulerInstrument from '../instruments/RulerInstrument';
import type { Pt } from '../instruments/geometry';
import { SliderRow } from '../lab/LabKit';
import { MEASURE_TOL, SHAPES, defaultDims, valueOk, type Dims } from './solidSpecs';
import CalculatorLauncher from '../calculator/CalculatorLauncher';
import { evaluate, hasOperator, numbersIn } from '../calculator/mathEval';

const label: CSSProperties = { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' };
const btn: CSSProperties = { border: 0, borderRadius: 8, padding: '10px 16px', color: 'white', background: '#f97316', fontWeight: 700, cursor: 'pointer' };
const RULER_START: Pt = { x: 40, y: 470 };

export function Field({ text, value, onChange, ok, disabled, placeholder }: { text: ReactNode; value: string; onChange: (v: string) => void; ok: boolean; disabled?: boolean; placeholder?: string }) {
    return (
        <label style={{ display: 'block', opacity: disabled ? 0.5 : 1 }}>
            <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#334155', marginBottom: 4 }}>{text}{ok && <span style={{ color: '#16a34a', marginLeft: 6 }}>✓</span>}</span>
            <input type="text" inputMode="decimal" autoComplete="off" value={value} disabled={disabled} placeholder={placeholder} onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
                style={{
                    width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 8, fontSize: 15,
                    border: `1px solid ${ok ? '#22c55e' : '#cbd5e1'}`, background: ok ? '#f0fdf4' : 'white', color: ok ? '#166534' : '#0f172a', fontWeight: ok ? 700 : 400,
                }} />
        </label>
    );
}

/** A small measurement box: the symbol on top (full name as a tooltip), so all boxes fit in one row. */
export function MiniField({ symbol, title, value, onChange, ok }: { symbol: string; title: string; value: string; onChange: (v: string) => void; ok: boolean }) {
    return (
        <label title={title} style={{ display: 'block', minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 14, fontWeight: 800, fontStyle: 'italic', color: ok ? '#16a34a' : '#b91c1c', textAlign: 'center', marginBottom: 3, whiteSpace: 'nowrap' }}>
                {symbol}{ok && <span style={{ fontStyle: 'normal', marginLeft: 3 }}>✓</span>}
            </span>
            <input type="text" inputMode="decimal" autoComplete="off" value={value} aria-label={title} placeholder="cm" onChange={e => onChange(e.target.value.replace(/[^0-9.]/g, ''))}
                style={{
                    width: '100%', boxSizing: 'border-box', padding: '7px 4px', borderRadius: 7, fontSize: 14, textAlign: 'center',
                    border: `1px solid ${ok ? '#22c55e' : '#cbd5e1'}`, background: ok ? '#f0fdf4' : 'white', color: ok ? '#166534' : '#0f172a', fontWeight: ok ? 700 : 400,
                }} />
        </label>
    );
}

export const symbolOf = (label: string) => label.split(',').pop()!.trim();
export const nameOf = (label: string) => { const t = label.split(',')[0].trim(); return t.charAt(0).toLowerCase() + t.slice(1); };

/**
 * Activities 2 and 3: choose a solid, set its size with sliders, open it into its net,
 * measure the marked lengths with the ruler, record them, key in the working, then the answer.
 */
export function useSolidLab(ids: string[], getContainer: () => HTMLDivElement | null, onDone: () => void) {
    const [shapeId, setShapeId] = useState(ids[0]);
    const shape = SHAPES[ids.includes(shapeId) ? shapeId : ids[0]];
    const [dims, setDims] = useState<Dims>(() => defaultDims(shape));
    const [measured, setMeasured] = useState<Record<string, string>>({});
    const [expr, setExpr] = useState('');
    const [answer, setAnswer] = useState('');
    const [feedback, setFeedback] = useState('');
    const [touched, setTouched] = useState(false);
    const [rulerPos, setRulerPos] = useState<Pt>(RULER_START);
    const [rulerAngle, setRulerAngle] = useState(0);
    const unfold = useUnfold();
    const startView = (id: string) => defaultView(id.startsWith('prism') ? -58 : -32);
    const [view, setView] = useState<View>(() => startView(shape.id));

    // Start the ruler at the bottom-left of the workspace, clear of the drawing.
    const rulerHome = (): Pt => { const h = getContainer()?.clientHeight ?? 540; return { x: 24, y: Math.max(120, h - 74) }; };
    useEffect(() => { setRulerPos(rulerHome()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const clearWork = () => { setMeasured({}); setExpr(''); setAnswer(''); setFeedback(''); };
    const choose = (id: string) => { setShapeId(id); setDims(defaultDims(SHAPES[id])); clearWork(); setTouched(false); unfold.reset(); setView(startView(id)); };
    const reset = () => { setDims(defaultDims(shape)); clearWork(); setTouched(false); setRulerPos(rulerHome()); setRulerAngle(0); unfold.reset(); setView(startView(shape.id)); };

    const solid = useMemo(() => shape.build?.(dims), [shape, dims]);
    const measures = shape.measures(dims);
    const mOk = measures.map(m => measured[m.key] !== undefined && measured[m.key].trim() !== '' && Math.abs(Number(measured[m.key]) - m.actual) <= MEASURE_TOL + 1e-9);
    const allMeasured = mOk.every(Boolean);
    const mVals: Dims = Object.fromEntries(measures.map(m => [m.key, Number(measured[m.key])]));
    // The complete working: one expression, built from the learner's own measurements.
    const exprVal = (() => { if (!expr.trim()) return null; try { return evaluate(expr, { angle: 'DEG' }); } catch { return null; } })();
    const target = shape.total(mVals);
    const valueRight = exprVal !== null && valueOk(String(exprVal), target);
    const typed = numbersIn(expr);
    const missing = measures.filter(m => !typed.some(n => Math.abs(n - mVals[m.key]) < 1e-9));
    const allWork = allMeasured && valueRight && hasOperator(expr) && missing.length === 0;
    const exprHint = !allMeasured || !expr.trim() || allWork ? ''
        : exprVal === null ? 'Check the expression: use numbers, + − × ÷, brackets and π (or 3.142).'
            : !hasOperator(expr) ? 'Write the full working, not just the answer.'
                : missing.length && valueRight ? `Show your measurement${missing.length > 1 ? 's' : ''} ${missing.map(m => `${symbolOf(m.label)} = ${measured[m.key]}`).join(', ')} in the working.`
                    : missing.length ? `Substitute your measurement${missing.length > 1 ? 's' : ''} for ${missing.map(m => symbolOf(m.label)).join(', ')} into the formula.`
                        : 'Not yet. Check that every part of the formula is included.';
    const solved = feedback.startsWith('Correct');

    const active = solved ? 3 : allWork ? 3 : allMeasured ? 2 : touched ? 1 : 0;

    const check = () => {
        if (valueOk(answer, shape.total(mVals))) { setFeedback('Correct! Your surface area matches your measurements.'); onDone(); }
        else setFeedback('Not yet. Add all the face areas together as the formula shows, then try again.');
    };

    // Shape picker (top-left dropdown) and the slider card (under Reset, top-right).
    const picker = { items: ids.map(id => ({ id, name: SHAPES[id].name })), current: shape.id, onSelect: choose };
    const sliders = (
        <>
            {shape.dims.map(d => (
                <SliderRow key={d.key} label={d.label} min={d.min} max={d.max} step={d.step} value={dims[d.key]}
                    onChange={v => { setDims({ ...dims, [d.key]: v }); clearWork(); setTouched(true); }} />
            ))}
            {solid && <UnfoldControl u={unfold} />}
        </>
    );

    // The drawing, which sits just below the fixed header and scrolls on its own.
    const canvas = solid
        ? <SolidNet solid={solid} t={unfold.t} view={view} onView={setView} caption={shape.caption} ariaName={shape.name} />
        : <SphereView r={dims.r} />;

    const ruler = <RulerInstrument pos={rulerPos} angle={rulerAngle} onPosChange={setRulerPos} onAngleChange={setRulerAngle} getContainer={getContainer} zIndex={55} />;

    const panel = (
        <>
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 10, padding: 14 }}>
                <div style={label}>Formula</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#9a3412', marginTop: 6 }}>{shape.formula}</div>
                <p style={{ margin: '7px 0 0', color: '#7c2d12', fontSize: 13 }}>{shape.note}</p>
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>1 · Measurements (cm)</div>
                <div style={{ display: 'grid', gridTemplateColumns: `repeat(${measures.length}, minmax(0, 1fr))`, gap: 6 }}>
                    {measures.map((m, i) => (
                        <MiniField key={m.key} symbol={symbolOf(m.label)} title={m.label} value={measured[m.key] ?? ''} ok={mOk[i]}
                            onChange={v => { setMeasured({ ...measured, [m.key]: v }); setFeedback(''); setTouched(true); }} />
                    ))}
                </div>
                <small style={{ color: '#64748b', display: 'block', marginTop: 6, lineHeight: 1.4 }}>
                    {measures.map(m => <Fragment key={m.key}><span style={{ whiteSpace: 'nowrap' }}><i style={{ fontWeight: 700 }}>{symbolOf(m.label)}</i> = {nameOf(m.label)};</span> </Fragment>)}
                    {!allMeasured && <>Each box turns green when your reading is within 2 mm.</>}
                </small>
            </div>

            <div style={{ opacity: allMeasured ? 1 : 0.55 }}>
                <div style={{ ...label, marginBottom: 6 }}>2 · Complete working</div>
                <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Substitute your measurements into <b style={{ color: '#9a3412' }}>{shape.template}</b></div>
                <input type="text" value={expr} disabled={!allMeasured} spellCheck={false} autoComplete="off" aria-label="Complete working as one expression"
                    placeholder=""
                    onChange={e => { setExpr(e.target.value); setFeedback(''); }}
                    style={{
                        width: '100%', boxSizing: 'border-box', padding: '9px 11px', borderRadius: 8, fontSize: 15, fontFamily: "'Consolas','Courier New',monospace",
                        border: `1px solid ${allWork ? '#22c55e' : '#cbd5e1'}`, background: allWork ? '#f0fdf4' : 'white', color: allWork ? '#166534' : '#0f172a', fontWeight: allWork ? 700 : 400,
                    }} />
                <div style={{ minHeight: 18, marginTop: 4, fontSize: 12.5 }}>
                    {allWork
                        ? <span style={{ color: '#16a34a', fontWeight: 700 }}>✓ Working is correct. Now work it out on the calculator.</span>
                        : exprHint && <span style={{ color: '#b45309' }}>{exprHint}</span>}
                </div>
                <details style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    <summary style={{ cursor: 'pointer' }}>Parts of the formula</summary>
                    <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{shape.steps.map(st => <li key={st.label}>{st.label}</li>)}</ul>
                    <div style={{ marginTop: 4 }}>Use * or × to multiply, / or ÷ to divide, brackets, and π or 3.142.</div>
                </details>
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>3 · Surface area (cm²)</div>
                <CalculatorLauncher />
                <Field text="Total surface area" value={answer} ok={solved} disabled={!allWork} placeholder={allWork ? 'Enter the total' : 'Complete the working first'}
                    onChange={v => { setAnswer(v); setFeedback(''); }} />
                <button onClick={check} disabled={!allWork} style={{ ...btn, width: '100%', marginTop: 12, opacity: allWork ? 1 : 0.5, cursor: allWork ? 'pointer' : 'not-allowed' }}>Check answer</button>
                {feedback && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 8, background: solved ? '#dcfce7' : '#fff7ed', color: solved ? '#166534' : '#9a3412', fontWeight: 700 }}>{feedback}</div>}
            </div>
        </>
    );

    return { picker, sliders, canvas, ruler, panel, active, solved, reset, procedure: SOLID_PROCEDURE };
}

export const SOLID_PROCEDURE: ReactNode[] = [
    <>Choose a shape and use the <strong>size sliders</strong> to set its dimensions.</>,
    <>Drag the solid to <strong>turn it round</strong> and see every face. Slide it open to its <strong>net</strong>, measure each red length with the <strong>ruler</strong> and record it.</>,
    <>Type the <strong>complete working</strong> as one expression, substituting your measurements into the formula.</>,
    <>Work it out with the <strong>calculator</strong>, enter the <strong>total surface area</strong>, then check it.</>,
];
