import { useState, useCallback } from 'react';
import SurfaceAreaCubes from './components/SurfaceAreaCubes';
import SurfaceAreaCuboids from './components/SurfaceAreaCuboids';
import SurfaceAreaCylinders from './components/SurfaceAreaCylinders';
import SurfaceAreaPrisms from './components/SurfaceAreaPrisms';
import Reflection from './components/Reflection';
import AreaCircle from './components/AreaCircle';
import AreaSector from './components/AreaSector';
import { ActivityMenu } from './components/lab/LabKit';
import { Section, CommonProps } from './types';
import { labTheme } from './theme/labTheme';

const sections: Section[] = [
    { id: 'cubes', name: 'Cubes' },
    { id: 'cuboids', name: 'Cuboids' },
    { id: 'cylinders', name: 'Cylinders' },
    { id: 'prisms', name: 'Prisms' },
    { id: 'circle-area', name: 'Circle Area' },
    { id: 'sector-area', name: 'Sector Area' },
    { id: 'reflection', name: 'Applications' },
];


function App() {
    const [current, setCurrent] = useState<string>('cubes');
    const [completed, setCompleted] = useState<string[]>([]);

    const markDone = useCallback((id: string) => {
        setCompleted(prev => prev.includes(id) ? prev : [...prev, id]);
    }, []);

    const activityMenu = (
        <ActivityMenu items={sections} current={current} completed={completed} onSelect={setCurrent} />
    );

    const renderSection = () => {
        const props: CommonProps = { markDone, activityMenu };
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

    return (
        <main style={{
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: labTheme.font,
            fontSize: '14px',
            background: 'white',
            overflow: 'auto'
        }}>
            {renderSection()}
        </main>
    );
}

export default App;
