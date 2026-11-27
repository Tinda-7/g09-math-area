import type { CSSProperties } from 'react';

// Shared look for the CEMASTEA math labs, copied from the Grade 8 geometry lab (the reference design).
// The same file lives in each lab repo; change all copies together.
export const labTheme = {
    accent: '#f97316',
    accentBorder: '#c2410c',
    text: '#334155',
    textDark: '#0f172a',
    muted: '#64748b',
    border: '#cbd5e1',
    borderLight: '#e2e8f0',
    panel: '#f8fafc',
    danger: '#991b1b',
    activeBg: '#f0fdf4',
    activeBorder: '#22c55e',
    activeText: '#166534',
    experimentBg: '#94a3b8',
    canvasBg: '#fdfaf0',
    font: 'Roboto, Arial, sans-serif',
} as const;

type ButtonOptions = { active?: boolean; danger?: boolean; accent?: boolean; disabled?: boolean };

// Canvas toolbar button: icon only on phones, icon + label from 768px up.
export function toolbarButton(isMobile: boolean, opts: ButtonOptions = {}): CSSProperties {
    const { active, danger, accent, disabled } = opts;
    return {
        background: accent ? labTheme.accent : active ? labTheme.activeBg : 'white',
        border: accent
            ? `0.0625rem solid ${labTheme.accentBorder}`
            : active ? `0.125rem solid ${labTheme.activeBorder}` : `0.0625rem solid ${labTheme.border}`,
        minWidth: '2rem',
        width: isMobile ? '2rem' : 'auto',
        height: '2rem',
        padding: isMobile ? 0 : '0.5rem 0.75rem',
        borderRadius: '0.5rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        fontWeight: 600,
        fontSize: '0.8333rem', // browser default button size, as in Geometry 8 (Tailwind preflight would give 16px)
        fontFamily: labTheme.font,
        color: accent ? 'white' : danger ? labTheme.danger : active ? labTheme.activeText : labTheme.text,
        boxShadow: accent ? '0 0.125rem 0.25rem rgba(0,0,0,0.12)' : '0 0.125rem 0.25rem rgba(0,0,0,0.05)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.375rem',
        transition: 'all 0.2s ease',
    };
}
