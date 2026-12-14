import { useEffect, useRef, useState } from 'react';
import GardenSceneFallback, {
    getGardenProgress,
    getGardenStage,
} from './seimba-garden-scene-fallback';

export { getGardenProgress, getGardenStage };

type Props = {
    growthPoints: number;
    plantedItems: string[];
    compact?: boolean;
    isWilted?: boolean;
};

export default function SeimbaGardenScene({
    growthPoints,
    plantedItems,
    compact = false,
    isWilted = false,
}: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);
    const stage = getGardenStage(growthPoints);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) {
            return;
        }

        let disposed = false;
        let disposeRenderer = () => {};
        const options = { compact, growthPoints, isWilted, plantedItems };

        void import('./seimba-garden-scene-renderer')
            .then(({ mountGardenScene }) => {
                if (disposed) {
                    return;
                }

                try {
                    disposeRenderer = mountGardenScene(container, options);
                    setWebglUnavailable(false);
                } catch (error) {
                    console.warn(
                        'SEIMBA Garden 3D could not initialize WebGL.',
                        error,
                    );
                    setWebglUnavailable(true);
                }
            })
            .catch((error: unknown) => {
                if (disposed) {
                    return;
                }

                console.warn('SEIMBA Garden 3D failed to load.', error);
                setWebglUnavailable(true);
            });

        return () => {
            disposed = true;
            disposeRenderer();
        };
    }, [compact, growthPoints, isWilted, plantedItems]);

    const ariaLabel = `Taman virtual tahap ${stage}, ${plantedItems.length} item terpasang, ${isWilted ? 'tanaman layu' : 'tanaman segar'}, tumbuh dari ${growthPoints} XP`;

    if (webglUnavailable) {
        return (
            <GardenSceneFallback
                compact={compact}
                growthPoints={growthPoints}
                plantedItems={plantedItems}
                isWilted={isWilted}
            />
        );
    }

    return (
        <div
            ref={containerRef}
            className={`seimba-garden-scene${compact ? ' is-compact' : ''}${isWilted ? ' is-wilted' : ''}`}
            role="img"
            aria-label={ariaLabel}
        />
    );
}
