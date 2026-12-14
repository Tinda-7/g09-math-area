import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CalcError, evaluate, lastPair, toFraction, type AngleUnit } from './mathEval';

/*
 * The working "brain" shared by both calculator look-alikes (the black two-line
 * natural-display model and the navy S-V.P.A.M.-style model). Each view lays out its own keys
 * and passes them here; this hook keeps the input line, cursor, result, memories,
 * SHIFT / ALPHA, set-up screens and display formats, and behaves like the real
 * calculators wherever a grade 8 learner is likely to go.
 */

export type Model = 'EX' | 'MS';
export type Cmd =
    | 'shift' | 'alpha' | 'mode' | 'menu' | 'setup' | 'clr' | 'reset' | 'optn' | 'drg' | 'on' | 'off'
    | 'left' | 'right' | 'up' | 'down' | 'del' | 'ins' | 'undo' | 'ac' | 'eq' | 'approx' | 'pct'
    | 'sd' | 'abc' | 'dc' | 'abcdc' | 'mplus' | 'mminus' | 'sto' | 'rcl' | 'recall'
    | 'eng' | 'engBack' | 'dms' | 'dmsBack' | 'fact' | 'hyp' | 'noop';
export type Action = { ins: string } | { cmd: Cmd };
export const ins = (s: string): Action => ({ ins: s });
export const cmd = (c: Cmd): Action => ({ cmd: c });

/** What a key does: its main action, and its SHIFT and ALPHA actions. */
export interface KeyDef {
    main: ReactNode; act: Action;
    shift?: ReactNode; sAct?: Action;
    alpha?: ReactNode; aAct?: Action;
    aria?: string;
}

export type Fmt = { k: 'Norm'; n: 1 | 2 } | { k: 'Fix'; n: number } | { k: 'Sci'; n: number };

/** What the result line shows. */
export type Out =
    | { kind: 'none' }
    | { kind: 'num'; mant: string; exp: number | null }
    | { kind: 'frac'; neg: boolean; whole: number | null; num: number; den: number }
    | { kind: 'text'; text: string }
    | { kind: 'pair'; a: [string, string]; b: [string, string] };

export interface Screen { lines: string[]; id: string }

const VARS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'X', 'Y'] as const;
const zeroVars = () => Object.fromEntries(VARS.map(v => [v, 0])) as Record<string, number>;
const CONTINUES = ['+', '−', '×', '÷', '^(', '²', '³', '⁻¹', '!', 'C', 'P', '%', 'ˣ√(', 'ˣ√'];
const HYP: Record<string, string> = {
    'sin(': 'sinh(', 'cos(': 'cosh(', 'tan(': 'tanh(',
    'sin⁻¹(': 'sinh⁻¹(', 'cos⁻¹(': 'cosh⁻¹(', 'tan⁻¹(': 'tanh⁻¹(',
};
const NUMERIC = /^[0-9.ᴇ]$/;

/** Format a number for the display in the chosen number format (Norm 1/2, Fix n, Sci n). */
export function formatNum(v: number, fmt: Fmt): { mant: string; exp: number | null } {
    if (v === 0 && fmt.k !== 'Sci') return { mant: fmt.k === 'Fix' ? (0).toFixed(fmt.n) : '0', exp: null };
    const a = Math.abs(v);
    const sci = (sig: number, trim: boolean) => {
        const [m, e] = v.toExponential(sig - 1).split('e');
        return { mant: trim ? String(Number(m)) : m, exp: Number(e) };
    };
    if (fmt.k === 'Sci') return sci(fmt.n === 0 ? 10 : fmt.n, false);
    if (a >= 1e10) return sci(10, true);
    if (fmt.k === 'Fix') return { mant: v.toFixed(fmt.n), exp: null };
    if (a < (fmt.n === 1 ? 1e-2 : 1e-9)) return sci(10, true);
    const digits = Math.max(0, 10 - Math.floor(Math.log10(a)) - 1);
    return { mant: String(Number(v.toFixed(Math.min(digits, 10)))), exp: null };
}

/** Degrees–minutes–seconds text, as the calculators show it: 63°52°41.° */
function dmsText(v: number): string {
    const neg = v < 0; let a = Math.abs(v);
    let d = Math.floor(a); a = (a - d) * 60;
    let m = Math.floor(a); let s = Math.round((a - m) * 60 * 100) / 100;
    if (s >= 60) { s -= 60; m++; }
    if (m >= 60) { m -= 60; d++; }
    return `${neg ? '-' : ''}${d}°${m}°${s}°`;
}

/** Prime factors of a whole number, e.g. 360 → 2³×3²×5 (FACT key). */
function factorText(v: number): string | null {
    if (!Number.isInteger(v) || v < 2 || v > 9999999999) return null;
    const parts: string[] = []; let n = v;
    const sup = (k: number) => (k === 1 ? '' : String(k).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join(''));
    for (let p = 2; p * p <= n && p < 1000; p++) {
        let k = 0; while (n % p === 0) { n /= p; k++; }
        if (k) parts.push(`${p}${sup(k)}`);
    }
    if (n > 1) parts.push(n < 1e6 ? String(n) : `(${n})`);
    return parts.join('×');
}

export function useCalcEngine(model: Model, onClose: () => void) {
    const [tokens, setTokens] = useState<string[]>([]);
    const [cursor, setCursor] = useState(0);
    const [result, setResult] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [shift, setShift] = useState(false);
    const [alpha, setAlpha] = useState(false);
    const [hyp, setHyp] = useState(false);
    const [angle, setAngle] = useState<AngleUnit>('DEG');
    const [fmt, setFmt] = useState<Fmt>({ k: 'Norm', n: 1 });
    const [vars, setVars] = useState<Record<string, number>>(zeroVars);
    const [ans, setAns] = useState(0);
    const [view, setView] = useState<'dec' | 'frac' | 'dms' | 'eng' | 'fact' | 'pair'>('dec');
    const [mixed, setMixed] = useState(model === 'MS');     // fraction results as a b/c (MS) or d/c (EX)
    const [mixedPref, setMixedPref] = useState(model === 'MS');
    const [engExp, setEngExp] = useState(0);
    const [history, setHistory] = useState<string[][]>([]);
    const [histIdx, setHistIdx] = useState(-1);
    const [screen, setScreen] = useState<Screen | null>(null);
    const [pend, setPend] = useState<'sto' | 'rcl' | null>(null);
    const [off, setOff] = useState(false);
    const [insert, setInsert] = useState(true);              // typing at the cursor inserts (SHIFT INS on the MS switches to typing over)
    const [wrap, setWrap] = useState(false);                // EX: SHIFT INS, then a function wraps the value before the cursor
    const [undo, setUndo] = useState<{ tokens: string[]; cursor: number }[]>([]);
    const [pairOut, setPairOut] = useState<[number, number] | null>(null);
    const shown = result !== null || error !== null;

    const clearLine = () => { setTokens([]); setCursor(0); setResult(null); setError(null); setView('dec'); setHistIdx(-1); setPairOut(null); };
    const env = { angle, ans, vars, M: vars.M };
    const run = (toks: string[]): number | null => {
        try { return evaluate(toks.join(''), env); }
        catch (e) { setError(e instanceof CalcError ? e.message : 'Syntax ERROR'); return null; }
    };
    const fracOf = (v: number) => toFraction(v);
    const showResult = (v: number, toks: string[], forceDec = false) => {
        setResult(v); setAns(v); setEngExp(0);
        const pr = toks[0] === 'Pol(' || toks[0] === 'Rec(' ? lastPair() : null;
        if (pr) {
            setPairOut([pr.a, pr.b]);
            if (model === 'MS') setVars(s => ({ ...s, E: pr.a, F: pr.b }));
            setView(model === 'EX' ? 'pair' : 'dec');
            return;
        }
        setPairOut(null);
        const hasFrac = toks.includes('⌟');
        if (!forceDec && toks.includes('°') && !toks.some(t => t.endsWith('(') || t === 'ʳ' || t === 'ᵍ')) { setView('dms'); return; }
        if (!forceDec && fracOf(v) && (model === 'EX' || hasFrac)) { setView('frac'); setMixed(mixedPref); }
        else setView('dec');
    };
    const remember = (toks: string[]) => { setHistory(h => [...h, toks].slice(-30)); setHistIdx(-1); };
    const snapshot = () => setUndo(u => [...u, { tokens, cursor }].slice(-30));

    /* ---------- set-up screens (MODE, SETUP, MENU, CLR, RESET, OPTN, DRG▸, RECALL) ---------- */
    const openScreen = (id: string) => {
        const L: Record<string, string[]> = {
            mode1: ['COMP   SD   REG', '  1     2    3'],
            mode2: ['Deg   Rad   Gra', ' 1     2     3'],
            mode3: ['Fix   Sci   Norm', ' 1     2     3'],
            fix: ['Fix 0~9?'], sci: ['Sci 1~9,0?'], norm: ['Norm 1~2?'],
            clr: ['Mcl   Mode   All', ' 1     2      3'],
            drg: [' D     R     G', ' 1     2     3'],
            menu: ['1:Calculate', '2:Statistics', '3:Table'],
            setup: ['1:Angle Unit', '2:Number Format', '3:Fraction Result'],
            sAngle: ['Angle Unit', '1:Degree', '2:Radian', '3:Gradian'],
            sFmt: ['Number Format', '1:Fix', '2:Sci', '3:Norm'],
            sFrac: ['Fraction Result', '1:ab/c', '2:d/c'],
            reset: ['Initialize All?', '', '[=]  :Yes', '[AC] :Cancel'],
            optn: ['1:Hyperbolic Func', '2:Angle Unit'],
            optnHyp: ['1:sinh   2:cosh', '3:tanh   4:sinh⁻¹', '5:cosh⁻¹ 6:tanh⁻¹'],
            optnAng: ['1:°', '2:ʳ', '3:ᵍ'],
            recall: [
                `A=${fmtShort(vars.A)}  B=${fmtShort(vars.B)}`, `C=${fmtShort(vars.C)}  D=${fmtShort(vars.D)}`,
                `E=${fmtShort(vars.E)}  F=${fmtShort(vars.F)}`, `M=${fmtShort(vars.M)}  x=${fmtShort(vars.X)}  y=${fmtShort(vars.Y)}`,
            ],
        };
        setScreen({ id, lines: L[id] ?? [] });
    };
    const fmtShort = (v: number) => formatNum(v, { k: 'Norm', n: 1 }).mant + (formatNum(v, { k: 'Norm', n: 1 }).exp !== null ? `ᴇ${formatNum(v, { k: 'Norm', n: 1 }).exp}` : '');
    const ANG: AngleUnit[] = ['DEG', 'RAD', 'GRA'];

    const screenDigit = (id: string, d: number) => {
        const done = () => setScreen(null);
        switch (id) {
            case 'mode1': if (d === 1) { done(); clearLine(); } return;      // only COMP is used in this lab
            case 'mode2': case 'sAngle': if (d >= 1 && d <= 3) { setAngle(ANG[d - 1]); done(); } return;
            case 'mode3': case 'sFmt':
                if (d === 1) openScreen('fix'); else if (d === 2) openScreen('sci'); else if (d === 3) openScreen('norm'); return;
            case 'fix': setFmt({ k: 'Fix', n: d }); done(); return;
            case 'sci': setFmt({ k: 'Sci', n: d }); done(); return;
            case 'norm': if (d === 1 || d === 2) { setFmt({ k: 'Norm', n: d }); done(); } return;
            case 'sFrac': if (d === 1 || d === 2) { setMixedPref(d === 1); setMixed(d === 1); done(); } return;
            case 'setup': if (d === 1) openScreen('sAngle'); else if (d === 2) openScreen('sFmt'); else if (d === 3) openScreen('sFrac'); return;
            case 'menu': if (d === 1) { done(); clearLine(); } return;      // Statistics and Table are not part of this lab
            case 'clr':
                if (d === 1 || d === 3) setVars(zeroVars());
                if (d === 2 || d === 3) { setAngle('DEG'); setFmt({ k: 'Norm', n: 1 }); }
                if (d >= 1 && d <= 3) { done(); clearLine(); }
                return;
            case 'drg': if (d >= 1 && d <= 3) { done(); insText(['°', 'ʳ', 'ᵍ'][d - 1]); } return;
            case 'optn': if (d === 1) openScreen('optnHyp'); else if (d === 2) openScreen('optnAng'); return;
            case 'optnHyp': if (d >= 1 && d <= 6) { done(); insText(['sinh(', 'cosh(', 'tanh(', 'sinh⁻¹(', 'cosh⁻¹(', 'tanh⁻¹('][d - 1]); } return;
            case 'optnAng': if (d >= 1 && d <= 3) { done(); insText(['°', 'ʳ', 'ᵍ'][d - 1]); } return;
        }
    };

    /* ---------- typing ---------- */
    const insText = (raw: string) => {
        let text = raw;
        if (hyp && HYP[text]) text = HYP[text];
        setHyp(false);
        if (error) return; // clear the error first (AC, DEL or ◀ ▶), as on the real calculators
        snapshot();
        if (shown) {
            // After "=": an operator carries on from Ans, anything else starts a new sum.
            const next = CONTINUES.includes(text) ? ['Ans', text] : [text];
            setTokens(next); setCursor(next.length); setResult(null); setView('dec'); setPairOut(null); return;
        }
        if (wrap && text.endsWith('(')) {
            // EX INS: wrap the number just before the cursor in the function.
            let s = cursor; while (s > 0 && NUMERIC.test(tokens[s - 1])) s--;
            const nt = [...tokens.slice(0, s), text, ...tokens.slice(s, cursor), ')', ...tokens.slice(cursor)];
            setTokens(nt); setCursor(cursor + 2); setWrap(false); return;
        }
        setWrap(false);
        const over = !insert && cursor < tokens.length;
        setTokens(t => [...t.slice(0, cursor), text, ...t.slice(cursor + (over ? 1 : 0))]);
        setCursor(cursor + 1);
    };

    const calc = (forceDec = false, extra?: string) => {
        if (error) return;
        const toks = extra ? [...tokens, extra] : tokens;
        if (!toks.length) return;
        if (shown && !extra) {           // "=" again repeats the last sum (with the new Ans)
            const v = run(toks); if (v === null) return; showResult(v, toks, forceDec); return;
        }
        const v = run(toks);
        if (v === null) { if (extra) setTokens(toks); return; }
        if (extra) { setTokens(toks); setCursor(toks.length); }
        showResult(v, toks, forceDec); remember(toks);
    };

    const press = (a: Action) => {
        const s = shift;
        setShift(false); setAlpha(false);
        if (off) { if ('cmd' in a && a.cmd === 'on') { setOff(false); clearLine(); setScreen(null); } return; }

        if (screen) {
            if ('ins' in a && /^\d$/.test(a.ins)) { screenDigit(screen.id, Number(a.ins)); return; }
            if ('cmd' in a) {
                if (a.cmd === 'ac' || a.cmd === 'on') { setScreen(null); return; }
                if (a.cmd === 'eq' && screen.id === 'reset') {
                    setVars(zeroVars()); setAngle('DEG'); setFmt({ k: 'Norm', n: 1 }); setAns(0); setHistory([]); setMixedPref(false);
                    setScreen(null); clearLine(); return;
                }
                if (a.cmd === 'mode') { const nx = { mode1: 'mode2', mode2: 'mode3' }[screen.id]; openScreen(nx ?? 'mode1'); return; }
                if (a.cmd === 'shift') { setShift(!s); return; }
                if (a.cmd === 'del' && screen.id !== 'mode1' && screen.id !== 'menu') { setScreen(null); return; }
            }
            return;
        }

        if ('ins' in a) { insText(a.ins); return; }

        switch (a.cmd) {
            case 'shift': setShift(!s); return;
            case 'alpha': setAlpha(!alpha); return;
            case 'hyp': setHyp(h => !h); return;
            case 'mode': openScreen('mode1'); return;
            case 'menu': openScreen('menu'); return;
            case 'setup': openScreen('setup'); return;
            case 'clr': openScreen('clr'); return;
            case 'reset': openScreen('reset'); return;
            case 'optn': openScreen('optn'); return;
            case 'drg': openScreen('drg'); return;
            case 'recall': openScreen('recall'); return;
            case 'on': clearLine(); setPend(null); setHyp(false); return;
            case 'off': setOff(true); setScreen(null); setPend(null); clearLine(); return;
            case 'ac': clearLine(); setPend(null); setHyp(false); setWrap(false); return;
            case 'left': if (shown) { setResult(null); setError(null); setPairOut(null); setCursor(tokens.length); } else setCursor(c => (c > 0 ? c - 1 : tokens.length)); return;
            case 'right': if (shown) { setResult(null); setError(null); setPairOut(null); setCursor(0); } else setCursor(c => (c < tokens.length ? c + 1 : 0)); return;
            case 'up': case 'down': {
                if (!history.length) return;
                let i: number;
                if (a.cmd === 'up') i = histIdx < 0 ? history.length - 1 : Math.max(0, histIdx - 1);
                else { if (histIdx < 0) return; i = histIdx + 1; if (i >= history.length) { clearLine(); return; } }
                setHistIdx(i); setTokens(history[i]); setCursor(history[i].length); setError(null);
                const v = (() => { try { return evaluate(history[i].join(''), env); } catch { return null; } })();
                if (v === null) setResult(null); else { setResult(v); setView('dec'); }
                return;
            }
            case 'del':
                if (shown) { setResult(null); setError(null); setPairOut(null); setCursor(tokens.length); return; }
                snapshot();
                if (!insert && cursor < tokens.length) { setTokens(t => [...t.slice(0, cursor), ...t.slice(cursor + 1)]); return; }
                if (cursor > 0) { setTokens(t => [...t.slice(0, cursor - 1), ...t.slice(cursor)]); setCursor(cursor - 1); }
                return;
            case 'ins':
                if (model === 'MS') setInsert(v => !v);
                else setWrap(w => !w);
                return;
            case 'undo': {
                if (!undo.length) return;
                const last = undo[undo.length - 1];
                setUndo(u => u.slice(0, -1)); setTokens(last.tokens); setCursor(last.cursor); setResult(null); setError(null); return;
            }
            case 'eq': calc(); return;
            case 'approx': calc(true); return;
            case 'pct': if (!shown) calc(false, '%'); return;
            case 'sd':
                if (result === null) return;
                if (view === 'frac') setView('dec');
                else if (fracOf(result)) { setView('frac'); setMixed(mixedPref); }
                return;
            case 'abc': // MS a b/c: types the fraction mark, or flips a shown result between fraction and decimal
                if (result !== null && !error) {
                    if (view === 'frac' && mixed) setView('dec');
                    else if (fracOf(result)) { setView('frac'); setMixed(true); }
                    return;
                }
                insText('⌟'); return;
            case 'dc':
                if (result !== null && fracOf(result)) { setView('frac'); setMixed(m => (view === 'frac' ? !m : false)); }
                return;
            case 'abcdc': if (result !== null && view === 'frac') setMixed(m => !m); return;
            case 'mplus': case 'mminus': {
                if (error) return;
                const v = shown ? result : tokens.length ? run(tokens) : null;
                if (v === null || v === undefined) return;
                setVars(x => ({ ...x, M: x.M + (a.cmd === 'mplus' ? v : -v) }));
                if (!shown && tokens.length) { remember(tokens); }
                setResult(v); setAns(v); setView('dec');
                return;
            }
            case 'sto': setPend('sto'); return;
            case 'rcl': setPend('rcl'); return;
            case 'eng': case 'engBack': {
                if (result === null || error) return;
                const base = result === 0 ? 0 : Math.floor(Math.log10(Math.abs(result)) / 3) * 3;
                const first = view !== 'eng';
                const e = first ? (a.cmd === 'eng' ? base : base + 3) : engExp + (a.cmd === 'eng' ? -3 : 3);
                setEngExp(e); setView('eng'); return;
            }
            case 'dms':
                if (result !== null && !error) { setView(v => (v === 'dms' ? 'dec' : 'dms')); return; }
                insText('°'); return;
            case 'dmsBack': if (result !== null && !error) setView('dms'); return;
            case 'fact':
                if (result !== null && !error) { if (factorText(result)) setView(v => (v === 'fact' ? 'dec' : 'fact')); else setError('Math ERROR'); }
                return;
            case 'noop': return;
        }
    };

    /** Press a key: SHIFT / ALPHA pick its second function; after STO / RCL a letter key picks a memory. */
    const pressKey = (k: KeyDef) => {
        const letter = k.aAct && 'ins' in k.aAct ? /^⟨(.)⟩$/.exec(k.aAct.ins)?.[1] : undefined;
        if (pend && !off) {
            setShift(false); setAlpha(false);
            if (letter) {
                if (pend === 'sto') {
                    const v = shown ? result : tokens.length ? run(tokens) : 0;
                    if (v !== null && v !== undefined) { setVars(x => ({ ...x, [letter]: v })); setResult(v); setAns(v); setView('dec'); if (!shown && tokens.length) remember(tokens); }
                } else { const v = vars[letter] ?? 0; setResult(v); setView('dec'); setTokens([`⟨${letter}⟩`]); setCursor(1); }
                setPend(null); return;
            }
            if ('cmd' in k.act && (k.act.cmd === 'ac' || k.act.cmd === 'shift' || k.act.cmd === 'alpha')) { if (k.act.cmd === 'ac') { setPend(null); return; } press(k.act); setPend(p => p); return; }
            return;
        }
        if (screen?.id === 'recall' && letter) { setScreen(null); insText(`⟨${letter}⟩`); setShift(false); setAlpha(false); return; }
        if (shift && k.sAct) press(k.sAct);
        else if (alpha && k.aAct) press(k.aAct);
        else press(k.act);
    };

    // Physical keyboard while the calculator is open (not while typing in a page box).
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

    // Turning OFF from the keys closes the pop-up after a moment, like switching the calculator off.
    const closeRef = useRef(onClose); closeRef.current = onClose;
    useEffect(() => { if (!off) return; const t = setTimeout(() => closeRef.current(), 900); return () => clearTimeout(t); }, [off]);

    /* ---------- what the result line shows ---------- */
    let out: Out = { kind: 'none' };
    if (error) out = { kind: 'text', text: error };
    else if (result !== null) {
        if (view === 'pair' && pairOut) {
            const f = (v: number) => { const r = formatNum(v, fmt); return r.exp === null ? r.mant : `${r.mant}ᴇ${r.exp}`; };
            const pol = tokens[0] === 'Pol(';
            out = { kind: 'pair', a: [pol ? 'r' : 'x', f(pairOut[0])], b: [pol ? 'θ' : 'y', f(pairOut[1])] };
        } else if (view === 'frac' && fracOf(result)) {
            const [h, k] = fracOf(result)!.replace('-', '').split('⌟').map(Number);
            const neg = result < 0;
            out = mixed && h > k ? { kind: 'frac', neg, whole: Math.floor(h / k), num: h % k, den: k } : { kind: 'frac', neg, whole: null, num: h, den: k };
        } else if (view === 'dms') out = { kind: 'text', text: dmsText(result) };
        else if (view === 'fact') out = { kind: 'text', text: factorText(result) ?? '' };
        else if (view === 'eng') {
            const m = result / 10 ** engExp;
            out = { kind: 'num', mant: String(Number(m.toPrecision(10))), exp: engExp };
        } else out = { kind: 'num', ...formatNum(result, fmt) };
    }

    return {
        tokens, cursor, shown, out, shift, alpha, hyp, angle, fmt, vars, screen, pend, off, insert, wrap,
        upAvail: history.length > 0 && histIdx !== 0, downAvail: histIdx >= 0,
        pressKey, press,
    };
}

/** How an input token is written on the screen. */
export function showToken(t: string, model: Model): string {
    const v = /^⟨(.)⟩$/.exec(t)?.[1];
    if (v) return model === 'EX' && (v === 'X' || v === 'Y') ? v.toLowerCase() : v;
    if (t === '⌟') return model === 'MS' ? '┘' : '⌟';
    if (t === 'ᴇ') return 'ᴇ';
    if (t === 'logₐ(') return 'log(';
    return t;
}
