import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { CalcError, evaluate, formatResult, toFraction, type AngleUnit } from './mathEval';

/*
 * A pop-up scientific calculator modelled on the common two-line school calculators
 * (the kind used in Kenyan classrooms). Generic brand only.
 *
 * Keys: SHIFT (gold labels), ALPHA (red labels), MODE (angle unit), ON, replay pad
 * ◀ ▶ (move the cursor / edit the last sum) ▲ (previous sum), x⁻¹ x! nCr nPr √ ∛ x² x³ ^
 * log 10ˣ ln eˣ (−) sin cos tan and their inverses, ( ), RCL / STO, S⇔D, M+ / M−,
 * digits, DEL, AC, × ÷ + −, ×10ˣ, π, Ran#, Ans, =.
 */

type Action =
    | { ins: string }
    | { cmd: 'shift' | 'alpha' | 'mode' | 'on' | 'left' | 'right' | 'up' | 'down' | 'del' | 'ac' | 'eq' | 'sd' | 'mplus' | 'mminus' | 'sto' };
interface Key { main: string; act: Action; shift?: string; sAct?: Action; alpha?: string; aAct?: Action; style: 'fn' | 'num' | 'del' | 'op' | 'eq' | 'top'; aria?: string }

const ins = (s: string): Action => ({ ins: s });
const cmd = (c: Extract<Action, { cmd: string }>['cmd']): Action => ({ cmd: c });

const FN_ROWS: Key[][] = [
    [
        { main: 'x⁻¹', act: ins('⁻¹'), shift: 'x!', sAct: ins('!'), style: 'fn', aria: 'reciprocal' },
        { main: 'nCr', act: ins('C'), shift: 'nPr', sAct: ins('P'), style: 'fn' },
        { main: '√', act: ins('√('), shift: '∛', sAct: ins('∛('), style: 'fn', aria: 'square root' },
        { main: 'x²', act: ins('²'), shift: 'x³', sAct: ins('³'), style: 'fn', aria: 'square' },
        { main: 'xʸ', act: ins('^('), style: 'fn', aria: 'power' },
        { main: 'log', act: ins('log('), shift: '10ˣ', sAct: ins('10^('), style: 'fn' },
    ],
    [
        { main: '(−)', act: ins('−'), alpha: 'A', style: 'fn', aria: 'negative' },
        { main: 'ln', act: ins('ln('), shift: 'eˣ', sAct: ins('e^('), alpha: 'e', aAct: ins('e'), style: 'fn' },
        { main: 'sin', act: ins('sin('), shift: 'sin⁻¹', sAct: ins('sin⁻¹('), style: 'fn' },
        { main: 'cos', act: ins('cos('), shift: 'cos⁻¹', sAct: ins('cos⁻¹('), style: 'fn' },
        { main: 'tan', act: ins('tan('), shift: 'tan⁻¹', sAct: ins('tan⁻¹('), style: 'fn' },
        { main: 'S⇔D', act: cmd('sd'), style: 'fn', aria: 'fraction or decimal' },
    ],
    [
        { main: 'RCL', act: ins('M'), shift: 'STO', sAct: cmd('sto'), style: 'fn', aria: 'recall memory' },
        { main: 'Abs', act: ins('Abs('), style: 'fn', aria: 'absolute value' },
        { main: '(', act: ins('('), style: 'fn' },
        { main: ')', act: ins(')'), style: 'fn' },
        { main: 'π', act: ins('π'), shift: 'e', sAct: ins('e'), style: 'fn', aria: 'pi' },
        { main: 'M+', act: cmd('mplus'), shift: 'M−', sAct: cmd('mminus'), alpha: 'M', aAct: ins('M'), style: 'fn', aria: 'memory plus' },
    ],
];

const NUM_ROWS: Key[][] = [
    [
        { main: '7', act: ins('7'), style: 'num' }, { main: '8', act: ins('8'), style: 'num' }, { main: '9', act: ins('9'), style: 'num' },
        { main: 'DEL', act: cmd('del'), style: 'del', aria: 'delete' }, { main: 'AC', act: cmd('ac'), style: 'del', aria: 'all clear' },
    ],
    [
        { main: '4', act: ins('4'), style: 'num' }, { main: '5', act: ins('5'), style: 'num' }, { main: '6', act: ins('6'), style: 'num' },
        { main: '×', act: ins('×'), style: 'op', aria: 'times' }, { main: '÷', act: ins('÷'), style: 'op', aria: 'divide' },
    ],
    [
        { main: '1', act: ins('1'), style: 'num' }, { main: '2', act: ins('2'), style: 'num' }, { main: '3', act: ins('3'), style: 'num' },
        { main: '+', act: ins('+'), style: 'op', aria: 'plus' }, { main: '−', act: ins('−'), style: 'op', aria: 'minus' },
    ],
    [
        { main: '0', act: ins('0'), style: 'num' }, { main: '.', act: ins('.'), shift: 'Ran#', sAct: ins('Ran#'), style: 'num', aria: 'point' },
        { main: '×10ˣ', act: ins('ᴇ'), shift: 'π', sAct: ins('π'), alpha: 'e', aAct: ins('e'), style: 'num', aria: 'times ten to the power' },
        { main: 'Ans', act: ins('Ans'), style: 'op' }, { main: '=', act: cmd('eq'), style: 'eq', aria: 'equals' },
    ],
];

const CONTINUES = ['+', '−', '×', '÷', '^(', '²', '³', '⁻¹', '!', 'C', 'P'];
const ANGLES: AngleUnit[] = ['DEG', 'RAD', 'GRA'];

const GOLD = '#e9b949';
const RED = '#ef6a5b';
const LCD_FONT = "'Consolas','Lucida Console','Courier New',monospace";

const keyFace: Record<Key['style'], CSSProperties> = {
    top: { background: 'linear-gradient(#4a4e55,#33363b)', color: '#f1f5f9', height: 24, fontSize: 11, borderRadius: 7 },
    fn: { background: 'linear-gradient(#4a4e55,#2f3237)', color: '#f8fafc', height: 26, fontSize: 12, borderRadius: 8 },
    num: { background: 'linear-gradient(#f4f4f1,#d9d9d4)', color: '#1f2328', height: 34, fontSize: 18, borderRadius: 9 },
    op: { background: 'linear-gradient(#f4f4f1,#d9d9d4)', color: '#1f2328', height: 34, fontSize: 17, borderRadius: 9 },
    del: { background: 'linear-gradient(#f39a3d,#d9761c)', color: 'white', height: 34, fontSize: 14, borderRadius: 9 },
    eq: { background: 'linear-gradient(#f4f4f1,#d9d9d4)', color: '#1f2328', height: 34, fontSize: 20, borderRadius: 9 },
};

function CalcKey({ k, onPress, small }: { k: Key; onPress: (a: Action) => void; small?: boolean }) {
    const [down, setDown] = useState(false);
    const face = keyFace[k.style];
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', height: 12, fontSize: small ? 8.5 : 9, fontWeight: 700, lineHeight: '12px', padding: '0 1px', whiteSpace: 'nowrap', overflow: 'visible' }}>
                <span style={{ color: GOLD }}>{k.shift ?? ''}</span>
                <span style={{ color: RED }}>{k.alpha ?? ''}</span>
            </div>
            <button type="button" aria-label={k.aria ?? k.main}
                onPointerDown={() => setDown(true)} onPointerUp={() => setDown(false)} onPointerLeave={() => setDown(false)}
                onClick={() => onPress(k.act)}
                style={{
                    ...face, border: 0, fontWeight: 700, cursor: 'pointer', padding: 0, fontFamily: 'Arial, Helvetica, sans-serif',
                    boxShadow: down ? 'inset 0 2px 3px rgba(0,0,0,.45)' : '0 3px 0 rgba(0,0,0,.55), 0 4px 5px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.35)',
                    transform: down ? 'translateY(2px)' : 'none', transition: 'transform 40ms',
                }}>{k.main}</button>
        </div>
    );
}

export default function ScientificCalculator({ onClose, onUse, useLabel = 'Put result in answer box' }: {
    onClose: () => void;
    onUse?: (value: string) => void;
    useLabel?: string;
}) {
    const [tokens, setTokens] = useState<string[]>([]);
    const [cursor, setCursor] = useState(0);
    const [result, setResult] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [shift, setShift] = useState(false);
    const [alpha, setAlpha] = useState(false);
    const [angle, setAngle] = useState<AngleUnit>('DEG');
    const [ans, setAns] = useState(0);
    const [mem, setMem] = useState(0);
    const [frac, setFrac] = useState(false);
    const [history, setHistory] = useState<string[][]>([]);
    const [histIdx, setHistIdx] = useState(-1);
    const [pos, setPos] = useState(() => ({ x: Math.max(16, window.innerWidth - 300 - 330), y: 70 }));
    const drag = useRef<{ dx: number; dy: number } | null>(null);
    const cursorRef = useRef<HTMLSpanElement>(null);
    const shown = result !== null || error !== null; // a result (or error) is on screen

    useEffect(() => { cursorRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [tokens, cursor]);

    const env = { angle, ans, M: mem };
    const run = (toks: string[]): number | null => {
        try { return evaluate(toks.join(''), env); }
        catch (e) { setError(e instanceof CalcError ? e.message : 'Syntax ERROR'); return null; }
    };

    const press = (a: Action) => {
        const s = shift, al = alpha;
        setShift(false); setAlpha(false);

        if ('cmd' in a) {
            switch (a.cmd) {
                case 'shift': setShift(!s); return;
                case 'alpha': setAlpha(!al); return;
                case 'mode': setAngle(ANGLES[(ANGLES.indexOf(angle) + 1) % 3]); return;
                case 'on': setTokens([]); setCursor(0); setResult(null); setError(null); setFrac(false); return;
                case 'ac': setTokens([]); setCursor(0); setResult(null); setError(null); setFrac(false); setHistIdx(-1); return;
                case 'left': if (shown) { setResult(null); setError(null); setCursor(tokens.length); } else setCursor(c => (c > 0 ? c - 1 : tokens.length)); return;
                case 'right': if (shown) { setResult(null); setError(null); setCursor(0); } else setCursor(c => (c < tokens.length ? c + 1 : 0)); return;
                case 'up': {
                    if (!history.length) return;
                    const i = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1);
                    setHistIdx(i); setTokens(history[i]); setCursor(history[i].length); setResult(null); setError(null); return;
                }
                case 'down': {
                    if (histIdx < 0) return;
                    const i = histIdx + 1;
                    if (i >= history.length) { setHistIdx(-1); setTokens([]); setCursor(0); setResult(null); setError(null); return; }
                    setHistIdx(i); setTokens(history[i]); setCursor(history[i].length); setResult(null); setError(null); return;
                }
                case 'del':
                    if (shown) { setResult(null); setError(null); setCursor(tokens.length); return; }
                    if (cursor > 0) { setTokens(t => [...t.slice(0, cursor - 1), ...t.slice(cursor)]); setCursor(cursor - 1); }
                    return;
                case 'sd': if (result !== null) setFrac(f => !f); return;
                case 'eq': {
                    if (error) return;
                    if (!tokens.length) return;
                    const v = run(tokens);
                    if (v === null) return;
                    setResult(v); setAns(v); setFrac(false);
                    setHistory(h => [...h, tokens].slice(-20)); setHistIdx(-1);
                    return;
                }
                case 'mplus': case 'mminus': case 'sto': {
                    if (error) return;
                    const v = result !== null ? result : tokens.length ? run(tokens) : 0;
                    if (v === null) return;
                    setMem(m => (a.cmd === 'mplus' ? m + v : a.cmd === 'mminus' ? m - v : v));
                    setResult(v); setAns(v);
                    if (tokens.length) setHistory(h => [...h, tokens].slice(-20));
                    return;
                }
            }
            return;
        }

        // Insert a symbol (or its SHIFT / ALPHA alternative, resolved by the caller).
        if (error) return; // as on a real calculator, clear the error first (AC, DEL or ◀ ▶)
        const text = a.ins;
        if (shown) {
            // After "=": an operator carries on from Ans, anything else starts a new sum.
            const next = CONTINUES.includes(text) ? ['Ans', text] : [text];
            setTokens(next); setCursor(next.length); setResult(null); setFrac(false); return;
        }
        setTokens(t => [...t.slice(0, cursor), text, ...t.slice(cursor)]);
        setCursor(cursor + 1);
    };

    const pressKey = (k: Key) => {
        if (shift && k.sAct) press(k.sAct);
        else if (alpha && k.aAct) press(k.aAct);
        else press(k.act);
    };

    // Physical keyboard support while the calculator is open (not while typing in a page box).
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement)?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;
            const map: Record<string, Action> = {
                Enter: cmd('eq'), '=': cmd('eq'), Backspace: cmd('del'), Escape: cmd('ac'), Delete: cmd('ac'),
                ArrowLeft: cmd('left'), ArrowRight: cmd('right'), ArrowUp: cmd('up'), ArrowDown: cmd('down'),
                '+': ins('+'), '-': ins('−'), '*': ins('×'), '/': ins('÷'), '^': ins('^('), '(': ins('('), ')': ins(')'), '.': ins('.'),
            };
            const a = /^[0-9]$/.test(e.key) ? ins(e.key) : map[e.key];
            if (a) { e.preventDefault(); press(a); }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    // Drag by the top of the case.
    const onDown = (e: RPointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button')) return;
        drag.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onMove = (e: RPointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const x = Math.min(Math.max(0, e.clientX - drag.current.dx), window.innerWidth - 120);
        const y = Math.min(Math.max(0, e.clientY - drag.current.dy), window.innerHeight - 80);
        setPos({ x, y });
    };
    const onUp = () => { drag.current = null; };

    const resultText = error ?? (result === null ? '' : frac ? (toFraction(result) ?? formatResult(result)) : formatResult(result));
    const [mant, expo] = resultText.includes('×10^') ? resultText.split('×10^') : [resultText, null];

    const indicator = (on: boolean, text: string, color = '#1c2117') => (
        <span style={{ opacity: on ? 1 : 0.07, color, fontWeight: 700 }}>{text}</span>
    );

    return (
        <div role="dialog" aria-label="Scientific calculator" style={{ position: 'fixed', left: pos.x, top: pos.y, zIndex: 1000, width: 292, userSelect: 'none', touchAction: 'none', fontFamily: 'Arial, Helvetica, sans-serif' }}>
            {/* case */}
            <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
                style={{
                    position: 'relative', padding: '14px 16px 22px', borderRadius: '26px 26px 44px 44px', cursor: drag.current ? 'grabbing' : 'grab',
                    background: 'linear-gradient(160deg,#4a4d53 0%,#2d2f33 45%,#202225 100%)',
                    boxShadow: '0 18px 40px rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.12), inset 0 -4px 0 rgba(0,0,0,.4), 0 0 0 2px #17181a',
                }}>
                <button type="button" onClick={onClose} aria-label="Close calculator" title="Close calculator"
                    style={{ position: 'absolute', top: -10, right: -10, width: 26, height: 26, borderRadius: '50%', border: '2px solid white', background: '#ef4444', color: 'white', fontWeight: 800, cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,.4)', lineHeight: '20px', padding: 0 }}>×</button>

                {/* brand strip + solar cell */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ lineHeight: 1.1 }}>
                        <div style={{ color: '#e5e7eb', fontWeight: 800, letterSpacing: '.18em', fontSize: 12 }}>SCIENTIFIC</div>
                        <div style={{ color: '#9ca3af', fontSize: 9, letterSpacing: '.08em', marginTop: 2 }}>SC-82 · TWO-LINE DISPLAY</div>
                    </div>
                    <div style={{ display: 'flex', gap: 2, padding: 3, background: '#1b1c1e', borderRadius: 4, boxShadow: 'inset 0 1px 2px rgba(0,0,0,.8)' }}>
                        {[0, 1, 2, 3].map(i => <div key={i} style={{ width: 17, height: 15, background: 'linear-gradient(135deg,#5b3b2c,#3a2419)', borderRadius: 1 }} />)}
                    </div>
                </div>

                {/* LCD */}
                <div style={{ padding: 7, borderRadius: 8, background: 'linear-gradient(#1b1c1f,#2a2c30)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.8)', marginBottom: 10 }}>
                    <div style={{ background: 'linear-gradient(#cfd8c0,#b9c4a8)', borderRadius: 3, padding: '3px 7px 5px', height: 74, boxSizing: 'border-box', boxShadow: 'inset 0 2px 6px rgba(0,0,0,.35)', fontFamily: LCD_FONT, color: '#1c2117', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', gap: 8, fontSize: 9, height: 11, lineHeight: '11px' }}>
                            {indicator(shift, 'S')}{indicator(alpha, 'A')}{indicator(mem !== 0, 'M')}
                            {indicator(angle === 'DEG', 'D')}{indicator(angle === 'RAD', 'R')}{indicator(angle === 'GRA', 'G')}
                            <span style={{ flex: 1 }} />{indicator(frac && result !== null, 'FRAC')}
                        </div>
                        <div style={{ fontSize: 16, height: 22, lineHeight: '22px', whiteSpace: 'nowrap', overflowX: 'hidden', overflowY: 'hidden' }}>
                            {tokens.map((t, i) => (
                                <span key={i}>
                                    {i === cursor && !shown && <span ref={cursorRef} className="calc-caret" style={{ borderLeft: '2px solid #1c2117', marginRight: -2 }} />}
                                    {t === 'ᴇ' ? <span style={{ fontSize: 12 }}>ᴇ</span> : t}
                                </span>
                            ))}
                            {cursor >= tokens.length && !shown && <span ref={cursorRef} className="calc-caret" style={{ borderLeft: '2px solid #1c2117' }}>&nbsp;</span>}
                        </div>
                        <div style={{ flex: 1, textAlign: 'right', fontSize: error ? 17 : 24, lineHeight: '30px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', letterSpacing: error ? 0 : '.02em' }}>
                            {mant}{expo !== null && <span style={{ fontSize: 14 }}>×10<sup style={{ fontSize: 11 }}>{expo}</sup></span>}
                        </div>
                    </div>
                </div>

                {/* top control row: SHIFT ALPHA  [replay pad]  MODE ON */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.6fr 1fr 1fr', gap: 7, alignItems: 'end', marginBottom: 6 }}>
                    <CalcKey k={{ main: 'SHIFT', act: cmd('shift'), style: 'top' }} onPress={press} />
                    <CalcKey k={{ main: 'ALPHA', act: cmd('alpha'), style: 'top' }} onPress={press} />
                    <div style={{ position: 'relative', height: 50, margin: '0 auto', width: 74 }}>
                        <div style={{ position: 'absolute', inset: 0, borderRadius: 26, background: 'linear-gradient(#5b6068,#33363b)', boxShadow: '0 3px 0 rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.25)' }} />
                        {([['▲', 'up', { left: 27, top: 1 }], ['◀', 'left', { left: 3, top: 15 }], ['▶', 'right', { right: 3, top: 15 }], ['▼', 'down', { left: 27, bottom: 1 }]] as const).map(([g, c, p]) => (
                            <button key={g} type="button" aria-label={{ '▲': 'previous sum', '◀': 'cursor left', '▶': 'cursor right', '▼': 'down' }[g]} onClick={() => press(cmd(c))}
                                style={{ position: 'absolute', ...p, width: 20, height: 20, border: 0, background: 'transparent', color: '#e5e7eb', fontSize: 10, cursor: 'pointer', padding: 0 }}>{g}</button>
                        ))}
                        <div style={{ position: 'absolute', left: 30, top: 18, width: 14, height: 14, borderRadius: '50%', background: '#2a2c30', boxShadow: 'inset 0 1px 2px rgba(0,0,0,.6)' }} />
                    </div>
                    <CalcKey k={{ main: 'MODE', act: cmd('mode'), style: 'top', aria: 'mode: change angle unit' }} onPress={press} small />
                    <CalcKey k={{ main: 'ON', act: cmd('on'), style: 'top' }} onPress={press} />
                </div>

                {/* function keys */}
                <div style={{ display: 'grid', gap: 4, marginBottom: 10 }}>
                    {FN_ROWS.map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6 }}>
                            {row.map(k => <CalcKey key={k.main} k={k} onPress={() => pressKey(k)} small />)}
                        </div>
                    ))}
                </div>

                {/* number keys */}
                <div style={{ display: 'grid', gap: 5 }}>
                    {NUM_ROWS.map((row, r) => (
                        <div key={r} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
                            {row.map(k => <CalcKey key={k.main} k={k} onPress={() => pressKey(k)} />)}
                        </div>
                    ))}
                </div>
            </div>

            {onUse && (
                <button type="button" disabled={result === null}
                    onClick={() => result !== null && onUse(String(Number(result.toPrecision(10))))}
                    style={{ display: 'block', width: '86%', margin: '8px auto 0', border: 0, borderRadius: 8, padding: '8px 10px', fontWeight: 700, fontSize: 13, cursor: result === null ? 'not-allowed' : 'pointer', background: result === null ? '#cbd5e1' : '#f97316', color: 'white', boxShadow: '0 2px 6px rgba(0,0,0,.25)' }}>
                    {useLabel}
                </button>
            )}
            <style>{'@keyframes calcBlink{50%{border-color:transparent}} .calc-caret{animation:calcBlink 1s step-end infinite}'}</style>
        </div>
    );
}
