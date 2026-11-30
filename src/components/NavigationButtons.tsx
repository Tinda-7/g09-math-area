import { labTheme } from '../theme/labTheme';

interface NavigationButtonsProps {
    currentIndex: number;
    total: number;
    onNavigate: (dir: 'next' | 'prev') => void;
}

// Back/Next in the Geometry 8 procedure-footer style: outlined Back, filled orange Next.
function NavigationButtons({ currentIndex, total, onNavigate }: NavigationButtonsProps) {
    const atStart = currentIndex === 0;
    const atEnd = currentIndex === total - 1;
    const base = {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.375rem',
        minWidth: '6.5rem',
        padding: '0.5rem 1rem',
        borderRadius: '0.5rem',
        fontSize: '0.9rem',
        fontWeight: 700,
        fontFamily: labTheme.font,
        transition: 'all 0.2s'
    } as const;
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', borderTop: `0.0625rem solid ${labTheme.borderLight}`, background: '#ffffff', boxShadow: '0 -0.25rem 0.75rem rgba(15, 23, 42, 0.05)', padding: '0.75rem 1.5rem' }}>
            <button onClick={() => onNavigate('prev')} disabled={atStart} aria-label="Go to previous activity"
                style={{
                    ...base,
                    border: `0.125rem solid ${atStart ? labTheme.borderLight : labTheme.accent}`,
                    background: '#ffffff',
                    color: atStart ? '#94a3b8' : labTheme.accentBorder,
                    cursor: atStart ? 'not-allowed' : 'pointer'
                }}>
                <span>←</span><span>BACK</span>
            </button>
            <button onClick={() => onNavigate('next')} disabled={atEnd} aria-label="Go to next activity"
                style={{
                    ...base,
                    border: `0.125rem solid ${atEnd ? labTheme.borderLight : labTheme.accent}`,
                    background: atEnd ? labTheme.borderLight : labTheme.accent,
                    color: atEnd ? '#94a3b8' : '#ffffff',
                    cursor: atEnd ? 'not-allowed' : 'pointer',
                    boxShadow: atEnd ? 'none' : '0 0.25rem 0.625rem rgba(249, 115, 22, 0.24)'
                }}>
                <span>NEXT</span><span>→</span>
            </button>
        </div>
    );
}

export default NavigationButtons;
