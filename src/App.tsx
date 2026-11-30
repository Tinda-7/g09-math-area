import { useState, useCallback, useRef, useEffect, ReactNode, MouseEvent } from 'react';
// Refreshing TS server
import NavigationButtons from './components/NavigationButtons';
import SurfaceAreaCubes from './components/SurfaceAreaCubes';
import SurfaceAreaCuboids from './components/SurfaceAreaCuboids';
import SurfaceAreaCylinders from './components/SurfaceAreaCylinders';
import SurfaceAreaPrisms from './components/SurfaceAreaPrisms';
import Reflection from './components/Reflection';
import AreaCircle from './components/AreaCircle';
import AreaSector from './components/AreaSector';
import { Section, CommonProps } from './types';
import { labTheme, toolbarButton } from './theme/labTheme';

interface NavItem extends Section {
    isDropdown?: boolean;
}

function App() {
    const [current, setCurrent] = useState<string>('cubes');
    const [completed, setCompleted] = useState<string[]>([]);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const sections: Section[] = [
        { id: 'cubes', name: 'Cubes', icon: '' },
        { id: 'cuboids', name: 'Cuboids', icon: '' },
        { id: 'cylinders', name: 'Cylinders', icon: '' },
        { id: 'prisms', name: 'Prisms', icon: '' },
        { id: 'circle-area', name: 'Circle Area', icon: '' },
        { id: 'sector-area', name: 'Sector Area', icon: '' },
        { id: 'reflection', name: 'Applications', icon: '' },
    ];

    const experiments = ['cubes', 'cuboids', 'cylinders', 'prisms', 'circle-area', 'sector-area'];

    const markDone = useCallback((id: string) => {
        setCompleted(prev => prev.includes(id) ? prev : [...prev, id]);
    }, []);

    const navigate = (dir: 'next' | 'prev') => {
        const idx = sections.findIndex(s => s.id === current);
        if (dir === 'next' && idx < sections.length - 1) setCurrent(sections[idx + 1].id);
        if (dir === 'prev' && idx > 0) setCurrent(sections[idx - 1].id);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const idx = sections.findIndex(s => s.id === current);
    const pct = (completed.length / sections.length) * 100;

    const navBtn: ReactNode = <NavigationButtons currentIndex={idx} total={sections.length} onNavigate={navigate} />;

    useEffect(() => {
        const handleClickOutside = (event: globalThis.MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const renderSection = () => {
        const props: CommonProps = { markDone, navBtn };
        switch (current) {
            case 'cubes': return <SurfaceAreaCubes {...props} />;
            case 'cuboids': return <SurfaceAreaCuboids {...props} />;
            case 'cylinders': return <SurfaceAreaCylinders {...props} />;
            case 'prisms': return <SurfaceAreaPrisms {...props} />;
            case 'circle-area': return <AreaCircle {...props} />;
            case 'sector-area': return <AreaSector {...props} />;
            case 'reflection': return <Reflection {...props} />;
            default: return null;
        }
    };

    const isExperimentActive = experiments.includes(current);

    const mainNavItems: NavItem[] = [
        { id: 'activities', name: 'Activities', isDropdown: true },
    ];

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: labTheme.font,
            fontSize: '14px',
            background: '#f7fafc'
        }}>
            {/* Header in the Geometry 8 palette: white bar, slate title, orange Activities button */}
            <header style={{
                background: '#ffffff',
                color: labTheme.textDark,
                borderBottom: `0.0625rem solid ${labTheme.borderLight}`,
                padding: '0',
                display: 'flex',
                alignItems: 'stretch',
                justifyContent: 'space-between',
                boxShadow: '0 0.125rem 0.25rem rgba(0,0,0,0.05)',
                zIndex: 1000,
                height: '60px'
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 2rem',
                    fontSize: '1.25rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '1px'
                }}>
                    Surface Area
                </div>

                {/* Navigation Tabs */}
                <nav style={{ display: 'flex', height: '100%', alignItems: 'center', paddingRight: '1rem' }}>
                    {mainNavItems.map((item) => {
                        const isActive = current === item.id || (item.isDropdown && isExperimentActive);
                        const isDone = completed.includes(item.id) || (item.isDropdown && experiments.every(e => completed.includes(e)));

                        return (
                            <div key={item.id} style={{ position: 'relative', display: 'flex' }} ref={item.isDropdown ? dropdownRef : null}>
                                <button
                                    onClick={() => {
                                        if (item.isDropdown) {
                                            setDropdownOpen(!dropdownOpen);
                                        } else {
                                            setCurrent(item.id);
                                            setDropdownOpen(false);
                                        }
                                    }}
                                    aria-haspopup={item.isDropdown ? 'menu' : undefined}
                                    aria-expanded={item.isDropdown ? dropdownOpen : undefined}
                                    style={{
                                        ...toolbarButton(false, { accent: true }),
                                        height: '2.25rem',
                                        whiteSpace: 'nowrap',
                                        position: 'relative',
                                        opacity: isActive ? 1 : 0.92
                                    }}
                                >
                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        {item.isDropdown ? `Activity: ${sections.find(s => s.id === current)?.name || 'Select'}` : item.name}
                                        {item.isDropdown && <span style={{ fontSize: '0.8rem' }}>▼</span>}
                                        {completed.includes(item.id) && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '-10px',
                                                right: '-12px',
                                                background: '#4cd137',
                                                width: '14px',
                                                height: '14px',
                                                borderRadius: '0',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                border: '1.5px solid white',
                                                boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                            }}>
                                                <span style={{ fontSize: '9px', fontWeight: 'bold', color: 'white' }}>✓</span>
                                            </div>
                                        )}
                                    </div>
                                </button>

                                {item.isDropdown && dropdownOpen && (
                                    <div style={{
                                        position: 'absolute',
                                        top: 'calc(100% + 0.375rem)',
                                        right: 0,
                                        width: '240px',
                                        background: '#ffffff',
                                        boxShadow: '0 0.5rem 1.5rem rgba(15, 23, 42, 0.15)',
                                        borderRadius: '0.5rem',
                                        padding: '0.25rem',
                                        zIndex: 1001,
                                        border: `0.0625rem solid ${labTheme.borderLight}`
                                    }}>
                                        {experiments.map((expId) => {
                                            const expSection = sections.find(s => s.id === expId);
                                            if (!expSection) return null;
                                            return (
                                                <button
                                                    key={expId}
                                                    onClick={() => {
                                                        setCurrent(expId);
                                                        setDropdownOpen(false);
                                                    }}
                                                    style={{
                                                        width: '100%',
                                                        padding: '12px 16px',
                                                        textAlign: 'left',
                                                        border: 'none',
                                                        borderRadius: '0.375rem',
                                                        background: current === expId ? '#fff7ed' : 'transparent',
                                                        color: current === expId ? labTheme.accentBorder : labTheme.text,
                                                        fontFamily: labTheme.font,
                                                        cursor: 'pointer',
                                                        fontSize: '0.95rem',
                                                        fontWeight: current === expId ? 700 : 500,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '12px',
                                                        transition: 'background 0.2s'
                                                    }}
                                                >
                                                    <span style={{ fontSize: '1.2rem' }}>{expSection.icon}</span>
                                                    <span style={{ flex: 1 }}>{expSection.name}</span>
                                                    {completed.includes(expId) && <span style={{ color: '#16a34a', fontWeight: 'bold' }}>✓</span>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </nav>
            </header>

            {/* Main Content Area */}
            <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'auto',
                background: 'white'
            }}>
                <main style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    padding: '0',
                    width: '100%',
                    margin: '0 auto',
                    minHeight: 'calc(100vh - 60px)'
                }}>
                    {renderSection()}
                </main>
            </div>
        </div>
    );
}

export default App;