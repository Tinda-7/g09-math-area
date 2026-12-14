/*
 * A small, safe expression evaluator (no eval) shared by the scientific calculator
 * and the "complete working" box. Understands:
 *   numbers (1.5, .5, 2ᴇ3), π / pi, e, Ans, M, Ran#
 *   + − - × * x ÷ /  ^  nCr nPr (as C / P), postfix ² ³ ⁻¹ !
 *   sin cos tan sin⁻¹ cos⁻¹ tan⁻¹ log ln √ ∛ 10^ e^ Abs (each opens a bracket)
 *   implicit multiplication: 2π, 3(4+1), 2sin(30), (1+2)(3+4)
 *   unclosed brackets are closed at the end, as on a real calculator.
 */

export type AngleUnit = 'DEG' | 'RAD' | 'GRA';
export interface EvalEnv { angle?: AngleUnit; ans?: number; M?: number; vars?: Record<string, number> }

/** The second value of the last Pol( / Rec( worked out (θ, or y), for the calculators' two-value display. */
let pair: { kind: 'pol' | 'rec'; a: number; b: number } | null = null;
export const lastPair = () => pair;
export class CalcError extends Error { constructor(public kind: 'Syntax' | 'Math') { super(`${kind} ERROR`); } }

type Tok =
    | { t: 'num'; v: number; text: string }
    | { t: 'op'; v: string }
    | { t: 'post'; v: string }
    | { t: 'fn'; v: string }
    | { t: '(' } | { t: ')' } | { t: ',' } | { t: 'frac' } | { t: 'dms' } | { t: ':' };

const FNS: [string, string][] = [
    ['sinh⁻¹(', 'asinh'], ['cosh⁻¹(', 'acosh'], ['tanh⁻¹(', 'atanh'],
    ['sinh(', 'sinh'], ['cosh(', 'cosh'], ['tanh(', 'tanh'],
    ['logₐ(', 'logab'], ['Pol(', 'pol'], ['Rec(', 'rec'], ['RanInt#(', 'ranint'], ['Rnd(', 'rnd'],
    ['sin⁻¹(', 'asin'], ['cos⁻¹(', 'acos'], ['tan⁻¹(', 'atan'],
    ['asin(', 'asin'], ['acos(', 'acos'], ['atan(', 'atan'],
    ['sin(', 'sin'], ['cos(', 'cos'], ['tan(', 'tan'],
    ['log(', 'log'], ['ln(', 'ln'], ['sqrt(', 'sqrt'], ['√(', 'sqrt'], ['∛(', 'cbrt'],
    ['10^(', 'pow10'], ['e^(', 'exp'], ['Abs(', 'abs'],
];

export function tokenize(src: string, env: EvalEnv = {}): Tok[] {
    const s = src.replace(/\s+/g, '');
    const out: Tok[] = [];
    let i = 0;
    while (i < s.length) {
        const rest = s.slice(i);
        const c = s[i];
        const fn = FNS.find(([k]) => rest.toLowerCase().startsWith(k.toLowerCase()));
        if (fn) { out.push({ t: 'fn', v: fn[1] }); i += fn[0].length; continue; }
        const num = /^(\d+\.?\d*|\.\d+)(?:(?:ᴇ|E)([-−]?\d+))?/.exec(rest);
        if (num) {
            const v = Number(num[1]) * (num[2] !== undefined ? 10 ** Number(num[2].replace('−', '-')) : 1);
            out.push({ t: 'num', v, text: num[0] }); i += num[0].length; continue;
        }
        if (rest.startsWith('Ran#')) { out.push({ t: 'num', v: Math.round(Math.random() * 1000) / 1000, text: 'Ran#' }); i += 4; continue; }
        if (rest.startsWith('Ans')) { out.push({ t: 'num', v: env.ans ?? 0, text: 'Ans' }); i += 3; continue; }
        if (/^pi/i.test(rest)) { out.push({ t: 'num', v: Math.PI, text: 'π' }); i += 2; continue; }
        if (c === 'π') { out.push({ t: 'num', v: Math.PI, text: 'π' }); i++; continue; }
        if (c === 'e') { out.push({ t: 'num', v: Math.E, text: 'e' }); i++; continue; }
        const vr = /^⟨([A-FMXY])⟩/.exec(rest);
        if (vr) { out.push({ t: 'num', v: env.vars?.[vr[1]] ?? 0, text: vr[1] }); i += vr[0].length; continue; }
        if (rest.startsWith('ˣ√')) { out.push({ t: 'op', v: 'root' }); i += 2; continue; }
        if (c === 'ʳ') { out.push({ t: 'post', v: 'rad' }); i++; continue; }
        if (c === 'ᵍ') { out.push({ t: 'post', v: 'grad' }); i++; continue; }
        if (c === ':') { out.push({ t: ':' } as Tok); i++; continue; }
        if (c === 'M') { out.push({ t: 'num', v: env.M ?? 0, text: 'M' }); i++; continue; }
        if (rest.startsWith('⁻¹')) { out.push({ t: 'post', v: 'inv' }); i += 2; continue; }
        if (c === '²') { out.push({ t: 'post', v: 'sq' }); i++; continue; }
        if (c === '³') { out.push({ t: 'post', v: 'cube' }); i++; continue; }
        if (c === '!') { out.push({ t: 'post', v: 'fact' }); i++; continue; }
        if (c === '%') { out.push({ t: 'post', v: 'pct' }); i++; continue; }
        if (c === ',') { out.push({ t: ',' }); i++; continue; }
        if (c === '⌟') { out.push({ t: 'frac' }); i++; continue; }
        if (c === '°') { out.push({ t: 'dms' }); i++; continue; }
        if ('+-−'.includes(c)) { out.push({ t: 'op', v: c === '+' ? '+' : '-' }); i++; continue; }
        if ('*×xX·'.includes(c)) { out.push({ t: 'op', v: '*' }); i++; continue; }
        if ('/÷'.includes(c)) { out.push({ t: 'op', v: '/' }); i++; continue; }
        if (c === '^') { out.push({ t: 'op', v: '^' }); i++; continue; }
        if (c === 'C' || c === 'P') { out.push({ t: 'op', v: c }); i++; continue; }
        if (c === '(' || c === '[') { out.push({ t: '(' }); i++; continue; }
        if (c === ')' || c === ']') { out.push({ t: ')' }); i++; continue; }
        throw new CalcError('Syntax');
    }
    return out;
}

function fact(n: number) {
    if (n < 0 || !Number.isInteger(n) || n > 170) throw new CalcError('Math');
    let r = 1; for (let k = 2; k <= n; k++) r *= k; return r;
}

export function evaluate(src: string, env: EvalEnv = {}): number {
    pair = null;
    const parts = src.split(':');
    if (parts.length > 1) { let v = 0; for (const q of parts) v = evaluateOne(q, env); return v; }
    return evaluateOne(src, env);
}

function evaluateOne(src: string, env: EvalEnv): number {
    const toks = tokenize(src, env);
    if (!toks.length) throw new CalcError('Syntax');
    let p = 0;
    const angle = env.angle ?? 'DEG';
    const toRad = (x: number) => angle === 'DEG' ? x * Math.PI / 180 : angle === 'GRA' ? x * Math.PI / 200 : x;
    const fromRad = (x: number) => angle === 'DEG' ? x * 180 / Math.PI : angle === 'GRA' ? x * 200 / Math.PI : x;
    const peek = () => toks[p];
    const startsOperand = (k?: Tok) => !!k && (k.t === 'num' || k.t === 'fn' || k.t === '(');

    // expr := term (('+'|'-') term)*
    function expr(): number {
        let v = term();
        for (let k = peek(); k && k.t === 'op' && (k.v === '+' || k.v === '-'); k = peek()) { p++; v = k.v === '+' ? v + term() : v - term(); }
        return v;
    }
    // term := comb (('*'|'/'| implicit) comb)*
    function term(): number {
        let v = comb();
        for (;;) {
            const k = peek();
            if (k && k.t === 'op' && (k.v === '*' || k.v === '/')) {
                p++; const r = comb();
                if (k.v === '/' && r === 0) throw new CalcError('Math');
                v = k.v === '*' ? v * r : v / r;
            } else if (startsOperand(k)) v *= comb();
            else return v;
        }
    }
    // comb := unary (('C'|'P') unary)*
    function comb(): number {
        let v = unary();
        for (let k = peek(); k && k.t === 'op' && (k.v === 'C' || k.v === 'P'); k = peek()) {
            p++; const r = unary();
            if (!Number.isInteger(v) || !Number.isInteger(r) || r < 0 || r > v) throw new CalcError('Math');
            v = k.v === 'C' ? fact(v) / (fact(r) * fact(v - r)) : fact(v) / fact(v - r);
        }
        return v;
    }
    // unary := ('-'|'+') unary | power
    function unary(): number {
        const k = peek();
        if (k && k.t === 'op' && (k.v === '-' || k.v === '+')) { p++; const v = unary(); return k.v === '-' ? -v : v; }
        return power();
    }
    // power := postfix ('^' unary)?   (right associative)
    function power(): number {
        const b = postfix();
        const k = peek();
        if (k && k.t === 'op' && k.v === '^') { p++; const e = unary(); const r = b ** e; if (!Number.isFinite(r)) throw new CalcError('Math'); return r; }
        if (k && k.t === 'op' && k.v === 'root') {               // x ˣ√ y = the x-th root of y
            p++; const y = unary();
            if (b === 0) throw new CalcError('Math');
            const odd = Number.isInteger(b) && Math.abs(b) % 2 === 1;
            if (y < 0 && !odd) throw new CalcError('Math');
            const r = y < 0 ? -((-y) ** (1 / b)) : y ** (1 / b);
            if (!Number.isFinite(r)) throw new CalcError('Math');
            return r;
        }
        return b;
    }
    function postfix(): number {
        let v = primary();
        for (let k = peek(); k && k.t === 'post'; k = peek()) {
            p++;
            if (k.v === 'sq') v = v * v;
            else if (k.v === 'cube') v = v * v * v;
            else if (k.v === 'inv') { if (v === 0) throw new CalcError('Math'); v = 1 / v; }
            else if (k.v === 'pct') v = v / 100;
            else if (k.v === 'rad') v = fromRad(v);
            else if (k.v === 'grad') v = fromRad(v * Math.PI / 200);
            else v = fact(v);
        }
        return v;
    }
    function group(): number {
        const v = expr();
        const k = peek();
        if (k && k.t === ')') p++;
        else if (k) throw new CalcError('Syntax'); // anything else here is out of place; end of input auto-closes
        return v;
    }
    function primary(): number {
        const k = peek();
        if (!k) throw new CalcError('Syntax');
        if (k.t === 'num') {
            p++;
            const nextNum = () => { const q = peek(); if (!q || q.t !== 'num') throw new CalcError('Syntax'); p++; return q.v; };
            // Fraction entry a⌟b (= a/b) or mixed number a⌟b⌟c (= a + b/c).
            if (peek()?.t === 'frac') {
                p++; const b = nextNum();
                if (peek()?.t === 'frac') { p++; const c = nextNum(); if (c === 0) throw new CalcError('Math'); return k.v + b / c; }
                if (b === 0) throw new CalcError('Math');
                return k.v / b;
            }
            // Degrees–minutes–seconds a°b°c° (= a + b/60 + c/3600).
            if (peek()?.t === 'dms') {
                p++; let v = k.v;
                const q1 = peek(), q2 = toks[p + 1];
                if (q1?.t === 'num' && q2?.t === 'dms') {
                    p += 2; v += q1.v / 60;
                    const q3 = peek(), q4 = toks[p + 1];
                    if (q3?.t === 'num' && q4?.t === 'dms') { p += 2; v += q3.v / 3600; }
                }
                return v;
            }
            return k.v;
        }
        if (k.t === '(') { p++; return group(); }
        if (k.t === 'fn') {
            p++;
            if (['logab', 'pol', 'rec', 'ranint'].includes(k.v)) {
                const a = expr();
                if (peek()?.t !== ',') throw new CalcError('Syntax');
                p++;
                const b = group();
                switch (k.v) {
                    case 'logab': if (a <= 0 || a === 1 || b <= 0) throw new CalcError('Math'); return Math.log(b) / Math.log(a);
                    case 'pol': pair = { kind: 'pol', a: Math.hypot(a, b), b: a === 0 && b === 0 ? 0 : fromRad(Math.atan2(b, a)) }; return pair.a;
                    case 'rec': pair = { kind: 'rec', a: a * Math.cos(toRad(b)), b: a * Math.sin(toRad(b)) }; return pair.a;
                    default: {
                        const lo = Math.ceil(Math.min(a, b)), hi = Math.floor(Math.max(a, b));
                        return lo + Math.floor(Math.random() * (hi - lo + 1));
                    }
                }
            }
            const x = group();
            let r: number;
            switch (k.v) {
                case 'sin': r = Math.sin(toRad(x)); break;
                case 'cos': r = Math.cos(toRad(x)); break;
                case 'tan': r = Math.tan(toRad(x)); if (Math.abs(r) > 1e15) throw new CalcError('Math'); break;
                case 'asin': if (Math.abs(x) > 1) throw new CalcError('Math'); r = fromRad(Math.asin(x)); break;
                case 'acos': if (Math.abs(x) > 1) throw new CalcError('Math'); r = fromRad(Math.acos(x)); break;
                case 'atan': r = fromRad(Math.atan(x)); break;
                case 'log': if (x <= 0) throw new CalcError('Math'); r = Math.log10(x); break;
                case 'ln': if (x <= 0) throw new CalcError('Math'); r = Math.log(x); break;
                case 'sqrt': if (x < 0) throw new CalcError('Math'); r = Math.sqrt(x); break;
                case 'cbrt': r = Math.cbrt(x); break;
                case 'pow10': r = 10 ** x; break;
                case 'exp': r = Math.exp(x); break;
                case 'abs': r = Math.abs(x); break;
                case 'sinh': r = Math.sinh(x); break;
                case 'cosh': r = Math.cosh(x); break;
                case 'tanh': r = Math.tanh(x); break;
                case 'asinh': r = Math.asinh(x); break;
                case 'acosh': if (x < 1) throw new CalcError('Math'); r = Math.acosh(x); break;
                case 'atanh': if (Math.abs(x) >= 1) throw new CalcError('Math'); r = Math.atanh(x); break;
                case 'rnd': r = Number(x.toPrecision(10)); break;
                default: throw new CalcError('Syntax');
            }
            // Clean tiny floating errors such as sin(180) = 1.2e-16.
            if (Math.abs(r) < 1e-12) r = 0;
            return r;
        }
        throw new CalcError('Syntax');
    }

    const v = expr();
    if (p < toks.length) throw new CalcError('Syntax');
    if (!Number.isFinite(v)) throw new CalcError('Math');
    return v;
}

/** The plain numbers typed in an expression (π, Ans etc. excluded). */
export function numbersIn(src: string): number[] {
    try { return tokenize(src).filter((k): k is Extract<Tok, { t: 'num' }> => k.t === 'num' && /^[\d.]/.test(k.text)).map(k => k.v); }
    catch { return []; }
}
/** True if the expression has at least one operator (so it is working, not just an answer). */
export function hasOperator(src: string): boolean {
    try { return tokenize(src).some(k => k.t === 'op' || k.t === 'post' || k.t === 'fn'); } catch { return false; }
}

/** Format a result the way a 10-digit calculator display does. */
export function formatResult(v: number): string {
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e10 || a < 1e-9) {
        const [m, e] = v.toExponential(9).split('e');
        return `${String(Number(m))}×10^${Number(e)}`;
    }
    const digits = Math.max(0, 10 - Math.floor(Math.log10(a)) - 1);
    return String(Number(v.toFixed(Math.min(digits, 10))));
}

/** Nearest simple fraction (for the S⇔D key), or null. */
export function toFraction(v: number): string | null {
    if (Number.isInteger(v)) return null;
    const sign = v < 0 ? '-' : '';
    let x = Math.abs(v), h1 = 1, h0 = 0, k1 = 0, k0 = 1;
    for (let i = 0; i < 20; i++) {
        const a = Math.floor(x);
        [h1, h0] = [a * h1 + h0, h1];
        [k1, k0] = [a * k1 + k0, k1];
        if (k1 > 9999) return null;
        if (Math.abs(Math.abs(v) - h1 / k1) < 1e-10) return `${sign}${h1}⌟${k1}`;
        x = 1 / (x - a);
        if (!Number.isFinite(x)) break;
    }
    return null;
}
