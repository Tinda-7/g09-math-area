import { useState, useCallback, useRef, useEffect, ReactNode, MouseEvent } from 'react';
// Refreshing TS server
import NavigationButtons from './components/NavigationButtons';
import Introduction from './components/Introduction';
import FormulaPresentation from './components/FormulaPresentation';
import SurfaceAreaCubes from './components/SurfaceAreaCubes';
import SurfaceAreaCuboids from './components/SurfaceAreaCuboids';
import SurfaceAreaCylinders from './components/SurfaceAreaCylinders';
import SurfaceAreaPrisms from './components/SurfaceAreaPrisms';
import RealLifeProblems from './components/RealLifeProblems';
import AssessmentQuiz from './components/AssessmentQuiz';
import Reflection from './components/Reflection';
import AreaCircle from './components/AreaCircle';
import AreaSector from './components/AreaSector';
import UnitConversions from './components/UnitConversions';
import UnitsOfMeasurement from './components/UnitsOfMeasurement';
import { Section, CommonProps } from './components/types';

interface NavItem extends Section {
    isDropdown?: boolean;
}

function App() {
    const [current, setCurrent] = useState<string>('intro');
    const [completed, setCompleted] = useState<string[]>([]);
    const [quizScore, setQuizScore] = useState<number | null>(null);
    const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const sections: Section[] = [
        { id: 'intro', name: 'Introduction', icon: '' },
        { id: 'pre-assessment', name: 'Pre-assessment', icon: '' },
        { id: 'cubes', name: 'Cubes', icon: '' },
        { id: 'cuboids', name: 'Cuboids', icon: '' },
        { id: 'cylinders', name: 'Cylinders', icon: '' },
        { id: 'prisms', name: 'Prisms', icon: '' },
        { id: 'units-measurement', name: 'Units of Measurement', icon: '' },
        { id: 'unit-conversions', name: 'Unit Conversions', icon: '' },
        { id: 'circle-area', name: 'Circle Area', icon: '' },
        { id: 'sector-area', name: 'Sector Area', icon: '' },
        { id: 'reallife', name: 'Observation & Analysis', icon: '' },
        { id: 'assessment', name: 'Post-assessment', icon: '' },
        { id: 'reflection', name: 'Applications', icon: '' },
    ];

    const experiments = ['cubes', 'cuboids', 'cylinders', 'prisms', 'units-measurement', 'unit-conversions', 'circle-area', 'sector-area'];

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
            case 'intro': return <Introduction {...props} />;
            case 'pre-assessment': return <FormulaPresentation {...props} />; // Using Theory as Pre-assessment for now
            case 'cubes': return <SurfaceAreaCubes {...props} />;
            case 'cuboids': return <SurfaceAreaCuboids {...props} />;
            case 'cylinders': return <SurfaceAreaCylinders {...props} />;
            case 'prisms': return <SurfaceAreaPrisms {...props} />;
            case 'units-measurement': return <UnitsOfMeasurement {...props} />;
            case 'unit-conversions': return <UnitConversions {...props} />;
            case 'circle-area': return <AreaCircle {...props} />;
            case 'sector-area': return <AreaSector {...props} />;
            case 'reallife': return <RealLifeProblems {...props} />;
            case 'assessment': return <AssessmentQuiz markDone={markDone} navBtn={navBtn} score={quizScore} setScore={setQuizScore} />;
            case 'reflection': return <Reflection {...props} />;
            default: return null;
        }
    };

    const isExperimentActive = experiments.includes(current);

    const mainNavItems: NavItem[] = [
        { id: 'intro', name: 'Introduction' },
        { id: 'pre-assessment', name: 'Pre-assessment' },
        { id: 'activities', name: 'Activities', isDropdown: true },
        { id: 'reallife', name: 'Observation & Analysis' },
        { id: 'assessment', name: 'Post-assessment' },
    ];

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: 'Arial, sans-serif',
            fontSize: '14px',
            background: '#f7fafc'
        }}>
            {/* Premium Top Header */}
            <header style={{
                background: '#0061a8',
                color: 'white',
                padding: '0.5rem 2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                zIndex: 1000,
                height: '80px'
            }}>

                {/* Navigation Tabs */}
                <nav style={{ display: 'flex', height: '100%', alignItems: 'stretch', width: '100%' }}>
                    {mainNavItems.map((item) => {
                        const isActive = current === item.id || (item.isDropdown && isExperimentActive);
                        const isDone = completed.includes(item.id) || (item.isDropdown && experiments.every(e => completed.includes(e)));

                        return (
                            <div key={item.id} style={{ position: 'relative', display: 'flex', flex: 1 }} ref={item.isDropdown ? dropdownRef : null}>
                                <button
                                    onClick={() => {
                                        if (item.isDropdown) {
                                            setDropdownOpen(!dropdownOpen);
                                        } else {
                                            setCurrent(item.id);
                                            setDropdownOpen(false);
                                        }
                                    }}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        padding: '0 1rem',
                                        border: 'none',
                                        background: isActive ? '#3498db' : 'transparent',
                                        color: 'white',
                                        cursor: 'pointer',
                                        fontWeight: 500,
                                        fontSize: '0.95rem',
                                        transition: 'all 0.2s ease',
                                        whiteSpace: 'nowrap',
                                        position: 'relative',
                                        height: '100%',
                                        width: '100%'
                                    }}
                                >
                                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {item.name}
                                        {item.isDropdown && <span style={{ fontSize: '0.7rem', marginLeft: '2px' }}>▼</span>}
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
                                        top: 'calc(100%)',
                                        right: 0,
                                        width: '240px',
                                        background: '#0061a8',
                                        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
                                        borderRadius: '0',
                                        padding: '0',
                                        zIndex: 1001,
                                        border: 'none'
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
                                                        borderRadius: '0',
                                                        background: current === expId ? '#3498db' : 'transparent',
                                                        color: 'white',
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
                                                    {completed.includes(expId) && <span style={{ color: '#48bb78', fontWeight: 'bold' }}>✓</span>}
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
                    padding: '2rem 1.5rem',
                    width: '100%',
                    margin: '0 auto',
                    minHeight: 'calc(100vh - 80px)'
                }}>
                    {renderSection()}
                </main>
            </div>
        </div>
    );
}

export default App;