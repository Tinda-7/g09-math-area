/*
 * The prisms, pyramids, cone and sphere of Activities 2 and 3.
 *
 * Each shape lists: the sizes the learner sets with sliders, how to build the solid in 3D
 * from those sizes, the lengths the learner must measure with the ruler, and the working
 * steps (each computed from the learner's own recorded measurements).
 */

export type V3 = [number, number, number];
export type Kind = 'base' | 'lateral';
export interface Face { v: number[]; parent: number; kind: Kind; label?: string }
/** A marked length: a dashed guide line (altitude, slant height, radius) or a labelled edge, lying on one face. */
export interface Mark { face: number; a: V3; b: V3; text: string; guide?: boolean }
export interface Solid { V: V3[]; F: Face[]; marks: Mark[] }

export type Dims = Record<string, number>;
export interface DimSpec { key: string; label: string; min: number; max: number; step: number; value: number }
export interface Measure { key: string; label: string; actual: number }
export interface Step { label: string; calc: (m: Dims) => number }
export interface ShapeSpec {
    id: string;
    name: string;
    formula: string;
    /** The formula written in the measured letters, for the complete-working box. */
    template: string;
    /** A sample expression in that form (made-up numbers). */
    example: string;
    note: string;
    caption: string;
    dims: DimSpec[];
    build?: (d: Dims) => Solid;          // absent for the sphere (no net)
    measures: (d: Dims) => Measure[];
    steps: Step[];
    total: (m: Dims) => number;
}

const PI = Math.PI;
const r1 = (x: number) => Math.round(x * 10) / 10;

// ---------------------------------------------------------------- builders (y up, base on y = 0)

function triPrism({ b, h, L }: Dims): Solid {
    const z0 = -L / 2, z1 = L / 2, x0 = -b / 2, x1 = b / 2;
    const V: V3[] = [[x0, 0, z0], [x1, 0, z0], [0, h, z0], [x0, 0, z1], [x1, 0, z1], [0, h, z1]];
    return {
        V,
        F: [
            { v: [0, 1, 4, 3], parent: -1, kind: 'lateral', label: 'rectangle' },
            { v: [1, 2, 5, 4], parent: 0, kind: 'lateral', label: 'rectangle' },
            { v: [2, 0, 3, 5], parent: 0, kind: 'lateral', label: 'rectangle' },
            { v: [0, 2, 1], parent: 0, kind: 'base' },
            { v: [3, 4, 5], parent: 0, kind: 'base', label: 'base' },
        ],
        marks: [
            { face: 3, a: V[0], b: V[1], text: 'b' },
            { face: 3, a: V[2], b: [0, 0, z0], text: 'h', guide: true },
            { face: 3, a: V[1], b: V[2], text: 's' },
            { face: 1, a: V[1], b: V[4], text: 'L' },
        ],
    };
}

function rectPrism({ l, w, h }: Dims): Solid {
    const x0 = -l / 2, x1 = l / 2, z0 = -w / 2, z1 = w / 2;
    const V: V3[] = [
        [x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1],
        [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1],
    ];
    return {
        V,
        F: [
            { v: [0, 1, 2, 3], parent: -1, kind: 'base', label: 'base' },
            { v: [0, 1, 5, 4], parent: 0, kind: 'lateral', label: 'side' },
            { v: [1, 2, 6, 5], parent: 0, kind: 'lateral', label: 'side' },
            { v: [2, 3, 7, 6], parent: 0, kind: 'lateral', label: 'side' },
            { v: [3, 0, 4, 7], parent: 0, kind: 'lateral', label: 'side' },
            { v: [4, 5, 6, 7], parent: 1, kind: 'base', label: 'top' },
        ],
        marks: [
            { face: 1, a: V[0], b: V[1], text: 'l' },
            { face: 4, a: V[3], b: V[0], text: 'w' },
            { face: 1, a: V[0], b: V[4], text: 'h' },
        ],
    };
}

function pyramid(base: V3[], H: number, marks: (V: V3[], apex: V3) => Mark[]): Solid {
    const c = base.reduce((s, p) => [s[0] + p[0] / base.length, 0, s[2] + p[2] / base.length] as V3, [0, 0, 0] as V3);
    const apex: V3 = [c[0], H, c[2]];
    const V: V3[] = [...base, apex];
    const n = base.length;
    return {
        V,
        F: [
            { v: base.map((_, i) => i), parent: -1, kind: 'base', label: 'base' },
            ...base.map((_, i) => ({ v: [i, (i + 1) % n, n], parent: 0, kind: 'lateral' as Kind })),
        ],
        marks: marks(V, apex),
    };
}
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

function triPyramid({ a, H }: Dims) {
    const ri = a / (2 * Math.sqrt(3)), R = a / Math.sqrt(3);
    return pyramid([[-a / 2, 0, -ri], [a / 2, 0, -ri], [0, 0, R]], H, (V, apex) => [
        { face: 1, a: V[0], b: V[1], text: 'a' },
        { face: 1, a: apex, b: mid(V[0], V[1]), text: 'l', guide: true },
        { face: 0, a: V[2], b: mid(V[0], V[1]), text: 'p', guide: true },
    ]);
}
function rectPyramid({ a, b, H }: Dims) {
    const B: V3[] = [[-a / 2, 0, -b / 2], [a / 2, 0, -b / 2], [a / 2, 0, b / 2], [-a / 2, 0, b / 2]];
    return pyramid(B, H, (V, apex) => [
        { face: 1, a: V[0], b: V[1], text: 'a' },
        { face: 1, a: apex, b: mid(V[0], V[1]), text: 'l₁', guide: true },
        { face: 4, a: V[3], b: V[0], text: 'b' },
        { face: 4, a: apex, b: mid(V[3], V[0]), text: 'l₂', guide: true },
    ]);
}
function sqPyramid({ a, H }: Dims) {
    const B: V3[] = [[-a / 2, 0, -a / 2], [a / 2, 0, -a / 2], [a / 2, 0, a / 2], [-a / 2, 0, a / 2]];
    return pyramid(B, H, (V, apex) => [
        { face: 1, a: V[0], b: V[1], text: 'a' },
        { face: 1, a: apex, b: mid(V[0], V[1]), text: 'l', guide: true },
    ]);
}

function cone({ r, H }: Dims, N = 48): Solid {
    const V: V3[] = Array.from({ length: N }, (_, i) => {
        const t = (2 * PI * i) / N + PI / 2;
        return [r * Math.cos(t), 0, r * Math.sin(t)] as V3;
    });
    V.push([0, H, 0]);
    const F: Face[] = [{ v: V.slice(0, N).map((_, i) => i), parent: -1, kind: 'base', label: 'base' }];
    // The curved surface is a chain of thin triangles, each hinged to the previous one.
    for (let i = 0; i < N; i++) F.push({ v: [i, (i + 1) % N, N], parent: i === 0 ? 0 : i, kind: 'lateral', label: i === Math.floor(N / 2) ? 'curved surface' : undefined });
    return {
        V, F,
        marks: [
            { face: 0, a: [0, 0, 0], b: V[N / 4], text: 'r', guide: true },
            { face: 1, a: V[N], b: V[0], text: 'l' },
        ],
    };
}

// ---------------------------------------------------------------- the shapes

const slantTri = (d: Dims) => Math.hypot(d.b / 2, d.h);

export const SHAPES: Record<string, ShapeSpec> = {
    'prism-tri': {
        id: 'prism-tri', name: 'Triangular-based prism', formula: 'SA = 2B + PL',
        template: '2 × ½ × b × h + (b + s + s) × L', example: '2*0.5*6*4+(6+5+5)*7',
        note: 'B = area of the triangular base (½ × b × h), P = perimeter of the triangle (b + s + s), L = length of the prism.',
        caption: 'Two triangular bases + three rectangles',
        dims: [
            { key: 'b', label: 'Triangle base', min: 3, max: 7, step: 0.5, value: 6 },
            { key: 'h', label: 'Triangle height', min: 2, max: 5, step: 0.5, value: 4 },
            { key: 'L', label: 'Prism length', min: 4, max: 9, step: 0.5, value: 7 },
        ],
        build: triPrism,
        measures: d => [
            { key: 'b', label: 'Base of triangle, b', actual: d.b },
            { key: 'h', label: 'Height of triangle, h', actual: d.h },
            { key: 's', label: 'Sloping side, s', actual: slantTri(d) },
            { key: 'L', label: 'Length of prism, L', actual: d.L },
        ],
        steps: [
            { label: 'Base area B = ½ × b × h', calc: m => 0.5 * m.b * m.h },
            { label: 'Perimeter P = b + s + s', calc: m => m.b + 2 * m.s },
            { label: 'Rectangles P × L', calc: m => (m.b + 2 * m.s) * m.L },
        ],
        total: m => m.b * m.h + (m.b + 2 * m.s) * m.L,
    },
    'prism-rect': {
        id: 'prism-rect', name: 'Rectangular-based prism', formula: 'SA = 2B + Ph',
        template: '2 × l × w + (2l + 2w) × h', example: '2*6*4+(2*6+2*4)*3',
        note: 'B = area of the base (l × w), P = perimeter of the base (2l + 2w), h = height of the prism.',
        caption: 'Two rectangular bases + four rectangular sides',
        dims: [
            { key: 'l', label: 'Length', min: 3, max: 8, step: 0.5, value: 6 },
            { key: 'w', label: 'Width', min: 2, max: 5, step: 0.5, value: 4 },
            { key: 'h', label: 'Height', min: 2, max: 5, step: 0.5, value: 3 },
        ],
        build: rectPrism,
        measures: d => [
            { key: 'l', label: 'Length, l', actual: d.l },
            { key: 'w', label: 'Width, w', actual: d.w },
            { key: 'h', label: 'Height, h', actual: d.h },
        ],
        steps: [
            { label: 'Base area B = l × w', calc: m => m.l * m.w },
            { label: 'Perimeter P = 2l + 2w', calc: m => 2 * (m.l + m.w) },
            { label: 'Sides P × h', calc: m => 2 * (m.l + m.w) * m.h },
        ],
        total: m => 2 * m.l * m.w + 2 * (m.l + m.w) * m.h,
    },
    'pyramid-tri': {
        id: 'pyramid-tri', name: 'Triangular-based pyramid', formula: 'SA = B + ½Pl',
        template: '½ × a × p + ½ × 3a × l', example: '0.5*5*4.3+0.5*3*5*5.2',
        note: 'The base is an equilateral triangle of side a and height p, so B = ½ × a × p and P = 3a. l = slant height of a face.',
        caption: 'Triangular base + 3 triangular faces',
        dims: [
            { key: 'a', label: 'Base side', min: 3, max: 7, step: 0.5, value: 5 },
            { key: 'H', label: 'Pyramid height', min: 3, max: 6, step: 0.5, value: 5 },
        ],
        build: triPyramid,
        measures: d => [
            { key: 'a', label: 'Base side, a', actual: d.a },
            { key: 'p', label: 'Height of base triangle, p', actual: (d.a * Math.sqrt(3)) / 2 },
            { key: 'l', label: 'Slant height, l', actual: Math.hypot(d.H, d.a / (2 * Math.sqrt(3))) },
        ],
        steps: [
            { label: 'Base area B = ½ × a × p', calc: m => 0.5 * m.a * m.p },
            { label: 'Perimeter P = 3a', calc: m => 3 * m.a },
            { label: 'Faces ½ × P × l', calc: m => 0.5 * 3 * m.a * m.l },
        ],
        total: m => 0.5 * m.a * m.p + 1.5 * m.a * m.l,
    },
    'pyramid-rect': {
        id: 'pyramid-rect', name: 'Rectangular-based pyramid', formula: 'SA = ab + al₁ + bl₂',
        template: 'a × b + a × l₁ + b × l₂', example: '6*4+6*4.5+4*5',
        note: 'Base a × b. The two faces on side a have slant height l₁; the two faces on side b have slant height l₂.',
        caption: 'Rectangular base + 4 triangular faces (two pairs)',
        dims: [
            { key: 'a', label: 'Base length', min: 3, max: 7, step: 0.5, value: 6 },
            { key: 'b', label: 'Base width', min: 3, max: 6, step: 0.5, value: 4 },
            { key: 'H', label: 'Pyramid height', min: 3, max: 6, step: 0.5, value: 4 },
        ],
        build: rectPyramid,
        measures: d => [
            { key: 'a', label: 'Base length, a', actual: d.a },
            { key: 'b', label: 'Base width, b', actual: d.b },
            { key: 'l1', label: 'Slant height on side a, l₁', actual: Math.hypot(d.H, d.b / 2) },
            { key: 'l2', label: 'Slant height on side b, l₂', actual: Math.hypot(d.H, d.a / 2) },
        ],
        steps: [
            { label: 'Base area B = a × b', calc: m => m.a * m.b },
            { label: 'Two faces on a: 2 × ½ × a × l₁', calc: m => m.a * m.l1 },
            { label: 'Two faces on b: 2 × ½ × b × l₂', calc: m => m.b * m.l2 },
        ],
        total: m => m.a * m.b + m.a * m.l1 + m.b * m.l2,
    },
    'pyramid-square': {
        id: 'pyramid-square', name: 'Square-based pyramid', formula: 'SA = B + ½Pl',
        template: 'a × a + ½ × 4a × l', example: '5*5+0.5*4*5*4.7',
        note: 'B = area of the square base (a × a), P = perimeter of the base (4a), l = slant height of a face.',
        caption: 'Square base + 4 triangular faces',
        dims: [
            { key: 'a', label: 'Base side', min: 3, max: 6, step: 0.5, value: 5 },
            { key: 'H', label: 'Pyramid height', min: 3, max: 6, step: 0.5, value: 4 },
        ],
        build: sqPyramid,
        measures: d => [
            { key: 'a', label: 'Base side, a', actual: d.a },
            { key: 'l', label: 'Slant height, l', actual: Math.hypot(d.H, d.a / 2) },
        ],
        steps: [
            { label: 'Base area B = a × a', calc: m => m.a * m.a },
            { label: 'Perimeter P = 4a', calc: m => 4 * m.a },
            { label: 'Faces ½ × P × l', calc: m => 2 * m.a * m.l },
        ],
        total: m => m.a * m.a + 2 * m.a * m.l,
    },
    cone: {
        id: 'cone', name: 'Cone', formula: 'SA = πr² + πrl',
        template: 'π × r × r + π × r × l', example: '3.142*3*3+3.142*3*5.8',
        note: 'r = radius of the base circle, l = slant height (the radius of the sector in the net). Use π = 3.142.',
        caption: 'Base circle + curved surface (opens into a sector)',
        dims: [
            { key: 'r', label: 'Base radius', min: 2, max: 4, step: 0.5, value: 3 },
            { key: 'H', label: 'Cone height', min: 4, max: 7, step: 0.5, value: 5 },
        ],
        build: cone,
        measures: d => [
            { key: 'r', label: 'Radius, r', actual: d.r },
            { key: 'l', label: 'Slant height, l', actual: Math.hypot(d.r, d.H) },
        ],
        steps: [
            { label: 'Base circle πr²', calc: m => PI * m.r * m.r },
            { label: 'Curved surface πrl', calc: m => PI * m.r * m.l },
        ],
        total: m => PI * m.r * (m.r + m.l),
    },
    sphere: {
        id: 'sphere', name: 'Sphere', formula: 'SA = 4πr²',
        template: '4 × π × r × r', example: '4*3.142*4*4',
        note: 'A sphere has one curved surface and no net. Measure its radius r. Use π = 3.142.',
        caption: 'A sphere has one curved surface',
        dims: [{ key: 'r', label: 'Radius', min: 2, max: 6, step: 0.5, value: 4 }],
        measures: d => [{ key: 'r', label: 'Radius, r', actual: d.r }],
        steps: [{ label: 'r² = r × r', calc: m => m.r * m.r }],
        total: m => 4 * PI * m.r * m.r,
    },
};

export const PRISM_IDS = ['prism-tri', 'prism-rect'];
export const SOLID_IDS = ['pyramid-tri', 'pyramid-rect', 'pyramid-square', 'cone', 'sphere'];

export const defaultDims = (s: ShapeSpec): Dims => Object.fromEntries(s.dims.map(d => [d.key, d.value]));

/** Measurement accepted within 2 mm of the true length. */
export const MEASURE_TOL = 0.2;
/** Working and answers accepted within 1.5 % (covers π = 3.142 or 22/7 and rounding). */
export const valueOk = (input: string, target: number) =>
    input.trim() !== '' && !Number.isNaN(Number(input)) && Math.abs(Number(input) - target) <= Math.max(0.05, Math.abs(target) * 0.015);
export { r1 };
