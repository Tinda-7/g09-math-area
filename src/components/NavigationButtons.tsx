interface NavigationButtonsProps {
    currentIndex: number;
    total: number;
    onNavigate: (dir: 'next' | 'prev') => void;
}

function NavigationButtons({ currentIndex, total, onNavigate }: NavigationButtonsProps) {
    return (
        <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #e2e8f0', width: '100%' }}>
            <button onClick={() => onNavigate('prev')} disabled={currentIndex === 0}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '0',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    border: 'none',
                    cursor: currentIndex === 0 ? 'not-allowed' : 'pointer',
                    background: currentIndex === 0 ? '#e2e8f0' : '#0061a8',
                    color: currentIndex === 0 ? '#94a3b8' : 'white'
                }}>
                <span>←</span><span>Back</span>
            </button>
            <button onClick={() => onNavigate('next')} disabled={currentIndex === total - 1}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem 1.5rem',
                    borderRadius: '0',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    border: 'none',
                    cursor: currentIndex === total - 1 ? 'not-allowed' : 'pointer',
                    background: currentIndex === total - 1 ? '#e2e8f0' : '#0061a8',
                    color: currentIndex === total - 1 ? '#94a3b8' : 'white'
                }}>
                <span>Next</span><span>→</span>
            </button>
        </div>
    );
}

export default NavigationButtons;