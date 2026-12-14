import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { SliderRow } from '../lab/LabKit';
import RulerInstrument from '../instruments/RulerInstrument';
import { PX_PER_CM, type Pt } from '../instruments/geometry';
import CalculatorLauncher from '../calculator/CalculatorLauncher';
import { evaluate, hasOperator, numbersIn } from '../calculator/mathEval';
import { MEASURE_TOL, valueOk } from '../solids/solidSpecs';
import { Field, MiniField, nameOf, symbolOf } from '../solids/SolidLab';

const label: CSSProperties = { fontSize: 12, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '.06em' };
const btn: CSSProperties = { border: 0, borderRadius: 8, padding: '8px 14px', color: 'white', background: '#f97316', fontWeight: 700, cursor: 'pointer' };

const POLYS = [
    { n: 5, name: 'Pentagon', letters: 'ABCDE' },
    { n: 6, name: 'Hexagon', letters: 'ABCDEF' },
];
const SIDE = { min: 3, max: 7, step: 0.5, value: 5 };

/**
 * A regular polygon drawn at true size (the ruler's scale) with side AB along the bottom,
 * centre O, triangle OAB shaded, and the dashed perpendicular height h from O to the
 * midpoint of AB. The right-angle mark sits inside triangle OAB.
 */
function PolygonDrawing({ n, side, letters }: { n: number; side: number; letters: string }) {
    const R = (side / (2 * Math.sin(Math.PI / n))) * PX_PER_CM;     // circumradius, px
    const a = R * Math.cos(Math.PI / n);                             // apothem, px
    // Vertex k: A (k = 0) bottom-left, B bottom-right, then C, D, ... going up the right side.
    const pt = (k: number, r = R): [number, number] => {
        const th = Math.PI / 2 + Math.PI / n - (2 * Math.PI * k) / n;
        return [r * Math.cos(th), r * Math.sin(th)];
    };
    const V = Array.from({ length: n }, (_, k) => pt(k));
    const [A, B] = V;
    const M: [number, number] = [0, a];
    const pad = 34, W = 2 * (R + pad);
    const sq = Math.min(12, a * 0.18);
    return (
        <svg width={W} height={W} viewBox={`${-R - pad} ${-R - pad} ${W} ${W}`} style={{ display: 'block', margin: '0 auto' }} role="img"
            aria-label={`Regular ${n}-sided polygon with triangle OAB and its perpendicular height h`}>
            <polygon points={V.map(p => p.join(',')).join(' ')} fill="#dbeafe" stroke="#1e3a8a" strokeWidth={2.4} strokeLinejoin="round" />
            <polygon points={`0,0 ${A.join(',')} ${B.join(',')}`} fill="#fb923c" fillOpacity={0.45} stroke="#ea580c" strokeWidth={2} strokeLinejoin="round" />
            <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#dc2626" strokeWidth={3} />
            {/* perpendicular height h, with its right-angle mark inside triangle OAB */}
            <line x1={0} y1={0} x2={M[0]} y2={M[1]} stroke="#dc2626" strokeWidth={2} strokeDasharray="6 5" />
            <path d={`M ${sq} ${a} L ${sq} ${a - sq} L 0 ${a - sq}`} fill="none" stroke="#dc2626" strokeWidth={1.6} />
            <text x={-9} y={a * 0.55} textAnchor="end" dominantBaseline="middle" fontSize={16} fontWeight={800} fontStyle="italic" fill="#dc2626" stroke="white" strokeWidth={3} paintOrder="stroke">h</text>
            <circle r={3.5} fill="#0f172a" />
            <text x={0} y={-10} textAnchor="middle" fontSize={16} fontWeight={700} fill="#0f172a">O</text>
            {V.map((p, k) => {
                const q = pt(k, R + 16);
                return <g key={k}><circle cx={p[0]} cy={p[1]} r={2.8} fill="#1e3a8a" />
                    <text x={q[0]} y={q[1]} textAnchor="middle" dominantBaseline="middle" fontSize={16} fontWeight={700} fill="#0f172a">{letters[k]}</text></g>;
            })}
        </svg>
    );
}

/** Activity 1: regular pentagon and hexagon, measured with the ruler, area from n equal triangles. */
export function usePolygonLab(getContainer: () => HTMLDivElement | null, onDone: () => void) {
    const [idx, setIdx] = useState(0);
    const [side, setSide] = useState(SIDE.value);
    const [measured, setMeasured] = useState<Record<string, string>>({});
    const [expr, setExpr] = useState('');
    const [answer, setAnswer] = useState('');
    const [feedback, setFeedback] = useState('');
    const [touched, setTouched] = useState(false);
    const [rulerPos, setRulerPos] = useState<Pt>({ x: 24, y: 470 });
    const [rulerAngle, setRulerAngle] = useState(0);
    const rulerHome = (): Pt => { const h = getContainer()?.clientHeight ?? 540; return { x: 24, y: Math.max(120, h - 74) }; };
    useEffect(() => { setRulerPos(rulerHome()); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const poly = POLYS[idx];
    const n = poly.n;
    const clearWork = () => { setMeasured({}); setExpr(''); setAnswer(''); setFeedback(''); };
    const choose = (i: number) => { setIdx(i); clearWork(); setTouched(false); };
    const reset = () => { setSide(SIDE.value); clearWork(); setTouched(false); setRulerPos(rulerHome()); setRulerAngle(0); };

    // Measured with the ruler: side AB and the line OA (= OB). n is counted, h is calculated.
    const R = side / (2 * Math.sin(Math.PI / n));
    const measures = [
        { key: 's', label: 'Side AB, s', actual: side },
        { key: 'r', label: 'Line OA (or OB), r', actual: R },
    ];
    const mOk = measures.map(m => (measured[m.key] ?? '').trim() !== '' && Math.abs(Number(measured[m.key]) - m.actual) <= MEASURE_TOL + 1e-9);
    const nOk = (measured.n ?? '').trim() !== '' && Number(measured.n) === n;
    const allMeasured = mOk.every(Boolean) && nOk;
    const mv = { s: Number(measured.s), r: Number(measured.r), n: Number(measured.n), h: Number(measured.h) };
    // h from the learner's own readings: h² = OA² − (AB/2)²
    const hTrue = Math.sqrt(Math.max(0, mv.r * mv.r - (mv.s / 2) ** 2));
    const hOk = allMeasured && (measured.h ?? '').trim() !== '' && Math.abs(mv.h - hTrue) <= Math.max(0.06, hTrue * 0.015);
    const target = n * 0.5 * mv.s * mv.h;

    const exprVal = (() => { if (!expr.trim()) return null; try { return evaluate(expr); } catch { return null; } })();
    const typed = numbersIn(expr);
    const need = [{ sym: 'n', v: mv.n }, { sym: 's', v: mv.s }, { sym: 'h', v: mv.h }];
    const missing = need.filter(m => !typed.some(x => Math.abs(x - m.v) < 1e-9));
    const valueRight = exprVal !== null && valueOk(String(exprVal), target);
    const allWork = hOk && valueRight && hasOperator(expr) && missing.length === 0;
    const exprHint = !hOk || !expr.trim() || allWork ? ''
        : exprVal === null ? 'Check the expression: use numbers, + − × ÷ and brackets.'
            : !hasOperator(expr) ? 'Write the full working, not just the answer.'
                : missing.length ? `Substitute your value${missing.length > 1 ? 's' : ''} for ${missing.map(m => m.sym).join(', ')} into the formula.`
                    : 'Not yet. Check each part of n × ½ × s × h.';
    const solved = feedback.startsWith('Correct');
    const active = solved ? 3 : allWork ? 3 : hOk ? 2 : touched ? 1 : 0;

    const check = () => {
        if (valueOk(answer, target)) { setFeedback('Correct! Your area matches your measurements.'); onDone(); }
        else setFeedback('Not yet. Work out your expression on the calculator again, then re-enter the total.');
    };

    const picker = { items: POLYS.map((p, i) => ({ id: String(i), name: p.name })), current: String(idx), onSelect: (id: string) => choose(Number(id)) };
    const sliders = (
        <SliderRow label="Polygon size" min={SIDE.min} max={SIDE.max} step={SIDE.step} value={side}
            onChange={v => { setSide(v); clearWork(); setTouched(true); }} />
    );

    const canvas = (
        <>
            <PolygonDrawing n={n} side={side} letters={poly.letters} />
        </>
    );

    const ruler = <RulerInstrument pos={rulerPos} angle={rulerAngle} onPosChange={setRulerPos} onAngleChange={setRulerAngle} getContainer={getContainer} zIndex={55} />;

    const panel = (
        <>
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 10, padding: 14 }}>
                <div style={label}>Formula</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#9a3412', marginTop: 6 }}>A = n × ½ × s × h</div>
                <p style={{ margin: '7px 0 0', color: '#7c2d12', fontSize: 13 }}>n = number of triangles equal to triangle OAB, s = side AB, h = perpendicular height from O to AB.</p>
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>1 · Measure and count</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
                    {measures.map((m, i) => (
                        <MiniField key={m.key} symbol={symbolOf(m.label)} title={m.label} value={measured[m.key] ?? ''} ok={mOk[i]}
                            onChange={v => { setMeasured({ ...measured, [m.key]: v }); setFeedback(''); setTouched(true); }} />
                    ))}
                    <label title="Number of triangles like OAB in the polygon, n" style={{ display: 'block', minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 14, fontWeight: 800, fontStyle: 'italic', color: nOk ? '#16a34a' : '#b91c1c', textAlign: 'center', marginBottom: 3 }}>n{nOk && <span style={{ fontStyle: 'normal', marginLeft: 3 }}>✓</span>}</span>
                        <input type="text" inputMode="numeric" autoComplete="off" value={measured.n ?? ''} aria-label="Number of triangles, n" placeholder="count"
                            onChange={e => { setMeasured({ ...measured, n: e.target.value.replace(/[^0-9]/g, '') }); setFeedback(''); setTouched(true); }}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '7px 4px', borderRadius: 7, fontSize: 14, textAlign: 'center', border: `1px solid ${nOk ? '#22c55e' : '#cbd5e1'}`, background: nOk ? '#f0fdf4' : 'white', color: nOk ? '#166534' : '#0f172a', fontWeight: nOk ? 700 : 400 }} />
                    </label>
                </div>
                <small style={{ color: '#64748b', display: 'block', marginTop: 6, lineHeight: 1.4 }}>
                    {measures.map(m => <Fragment key={m.key}><span><i style={{ fontWeight: 700 }}>{symbolOf(m.label)}</i> = {nameOf(m.label)};</span> </Fragment>)}
                    <span><i style={{ fontWeight: 700 }}>n</i> = number of triangles like OAB.</span> {!allMeasured && <>Lengths turn green within 2 mm.</>}
                </small>
            </div>

            <div style={{ opacity: allMeasured ? 1 : 0.55 }}>
                <div style={{ ...label, marginBottom: 6 }}>2 · Height h (cm)</div>
                <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Use <b style={{ color: '#9a3412' }}>Pythagoras' theorem</b> to calculate the height h, then type it in the box.</div>
                <MiniField symbol="h" title="Height from O to AB, h (calculated)" value={measured.h ?? ''} ok={hOk}
                    onChange={v => { setMeasured({ ...measured, h: v }); setFeedback(''); }} />
                {allMeasured && (measured.h ?? '').trim() !== '' && !hOk && <small style={{ color: '#b45309', display: 'block', marginTop: 4 }}>Not yet. Check your Pythagoras' theorem working.</small>}
            </div>

            <div style={{ opacity: hOk ? 1 : 0.55 }}>
                <div style={{ ...label, marginBottom: 6 }}>3 · Complete working</div>
                <div style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Substitute your values into <b style={{ color: '#9a3412' }}>n × ½ × s × h</b></div>
                <input type="text" value={expr} disabled={!hOk} spellCheck={false} autoComplete="off" aria-label="Complete working as one expression"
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
            </div>

            <div>
                <div style={{ ...label, marginBottom: 8 }}>4 · Area (cm²)</div>
                <CalculatorLauncher />
                <Field text={`Area of the ${poly.name.toLowerCase()}`} value={answer} ok={solved} disabled={!allWork} placeholder={allWork ? 'Enter the total' : 'Complete the working first'}
                    onChange={v => { setAnswer(v); setFeedback(''); }} />
                <button onClick={check} disabled={!allWork} style={{ ...btn, padding: '10px 16px', width: '100%', marginTop: 12, opacity: allWork ? 1 : 0.5, cursor: allWork ? 'pointer' : 'not-allowed' }}>Check answer</button>
                {feedback && <div role="status" style={{ marginTop: 12, padding: 12, borderRadius: 8, background: solved ? '#dcfce7' : '#fff7ed', color: solved ? '#166534' : '#9a3412', fontWeight: 700 }}>{feedback}</div>}
            </div>
        </>
    );

    return { picker, sliders, canvas, ruler, panel, active, solved, reset, procedure: POLYGON_PROCEDURE };
}

export const POLYGON_PROCEDURE: ReactNode[] = [
    <>Choose the <strong>pentagon</strong> or <strong>hexagon</strong> and set its size with the slider.</>,
    <>Use the <strong>ruler</strong> or a <strong>divider</strong> to measure side <strong>AB</strong> and the line <strong>OA/OB</strong>, then use those two measurements to calculate the height <strong>h</strong>.</>,
    <>Count the triangles <strong>n</strong> and type the <strong>complete working</strong>: n × ½ × s × h, using your values.</>,
    <>Work it out with the <strong>calculator</strong>, enter the <strong>area</strong>, then check it.</>,
];
