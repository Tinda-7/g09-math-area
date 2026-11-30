import type { ReactNode } from 'react';

export interface Section {
    id: string;
    name: string;
}

export interface CommonProps {
    markDone: (id: string) => void;
    /** The Activities button; each activity puts it in its canvas toolbar. */
    activityMenu: ReactNode;
}
