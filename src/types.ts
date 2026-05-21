import { ReactNode } from 'react';

export interface Section {
    id: string;
    name: string;
    icon?: string;
}

export interface CommonProps {
    markDone: (id: string) => void;
    navBtn: ReactNode;
}

export interface AssessmentQuizProps extends CommonProps {
    score: number | null;
    setScore: (score: number | null) => void;
}
