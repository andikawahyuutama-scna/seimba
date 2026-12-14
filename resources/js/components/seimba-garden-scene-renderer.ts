import * as THREE from 'three';
import { getGardenStage } from './seimba-garden-scene-fallback';

type RendererOptions = {
    growthPoints: number;
    plantedItems: string[];
    compact?: boolean;
    isWilted: boolean;
};

const WILT_COLORS = {
    stem: 0x816b4d,
    leaf: 0x92815b,
    highlight: 0xa9996d,
};

const FRESH_COLORS = {
    stem: 0x765a3a,
    leaf: 0x4f7445,
    highlight: 0x7d9958,
};

function makeMaterial(
    color: number,
    roughness = 0.88,
): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ color, roughness });
}

function addMesh(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number],
): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    parent.add(mesh);

    return mesh;
}

function addPlant(
    scene: THREE.Scene,
    position: [number, number, number],
    scale: number,
    stage: number,
    isWilted: boolean,
    isTree: boolean,
): THREE.Group {
    const group = new THREE.Group();
    group.position.set(...position);
    group.scale.setScalar(scale);
    group.rotation.z = isWilted ? -0.2 : 0;
    scene.add(group);

    const colors = isWilted ? WILT_COLORS : FRESH_COLORS;
    const stemMaterial = makeMaterial(colors.stem);
    const leafMaterial = makeMaterial(colors.leaf);
    const highlightMaterial = makeMaterial(colors.highlight);

    const stemHeight = isTree ? 1.15 : 0.62;
    const stem = addMesh(
        group,
        new THREE.CylinderGeometry(
            isTree ? 0.11 : 0.045,
            isTree ? 0.17 : 0.075,
            stemHeight,
            8,
        ),
        stemMaterial,
        [0, stemHeight / 2, 0],
    );
    stem.rotation.z = isWilted ? -0.18 : 0;

    const canopy = new THREE.Group();
    canopy.position.y = stemHeight * 0.72;
    canopy.rotation.z = isWilted ? -0.24 : 0;
    group.add(canopy);

    const canopyScale = isTree ? 0.62 : 0.42;
    const leafOffsets: [number, number, number, number, number, number][] = [
        [-0.24, 0.05, 0, 0.38, 0.32, 0.34],
        [0.2, 0.12, -0.04, 0.42, 0.36, 0.4],
        [0, 0.43, 0.03, 0.42, 0.4, 0.38],
        [-0.39, 0.36, 0.03, 0.3, 0.28, 0.3],
        [0.39, 0.38, -0.01, 0.31, 0.29, 0.3],
    ];

    leafOffsets.forEach(([x, y, z, sx, sy, sz], index) => {
        const leaf = addMesh(
            canopy,
            new THREE.SphereGeometry(0.5, 10, 8),
            index % 2 === 0 ? leafMaterial : highlightMaterial,
            [x * canopyScale, y * canopyScale, z * canopyScale],
        );
        leaf.scale.set(
            sx * canopyScale * 2,
            sy * canopyScale * 2,
            sz * canopyScale * 2,
        );
    });

    if (stage >= 3 && !isWilted) {
        const flowerMaterial = makeMaterial(0xe4c978, 0.55);
        [
            [-0.22, 0.38, 0.18],
            [0.22, 0.25, -0.16],
            [0.02, 0.62, 0.1],
        ].forEach((flowerPosition) => {
            addMesh(
                canopy,
                new THREE.SphereGeometry(0.075, 8, 6),
                flowerMaterial,
                [
                    flowerPosition[0] * canopyScale,
                    flowerPosition[1] * canopyScale,
                    flowerPosition[2] * canopyScale,
                ],
            );
        });
    }

    return group;
}

function addSteppingStones(scene: THREE.Scene): void {
    const stoneMaterial = makeMaterial(0xb9ad91);
    const topMaterial = makeMaterial(0xd8cfb7);

    [-0.95, -0.2, 0.55, 1.3].forEach((z, index) => {
        const x = 0.16 + Math.sin(index * 0.7) * 0.12;
        const stone = addMesh(
            scene,
            new THREE.CylinderGeometry(0.36, 0.4, 0.12, 8),
            stoneMaterial,
            [x, 0.18, z],
        );
        stone.rotation.y = index * 0.35;

        addMesh(
            scene,
            new THREE.CylinderGeometry(0.31, 0.34, 0.035, 8),
            topMaterial,
            [x, 0.255, z],
        );
    });
}

function addPond(scene: THREE.Scene, position: [number, number, number]): void {
    const rim = addMesh(
        scene,
        new THREE.CylinderGeometry(0.88, 0.94, 0.18, 32),
        makeMaterial(0x76805c),
        position,
    );
    rim.scale.set(1.3, 1, 0.78);

    const water = addMesh(
        scene,
        new THREE.CylinderGeometry(0.77, 0.82, 0.04, 32),
        new THREE.MeshStandardMaterial({
            color: 0x79a9a0,
            roughness: 0.25,
            metalness: 0.12,
        }),
        [position[0], position[1] + 0.11, position[2]],
    );
    water.scale.set(1.28, 1, 0.76);
}

function addLantern(
    scene: THREE.Scene,
    position: [number, number, number],
): void {
    const pole = addMesh(
        scene,
        new THREE.CylinderGeometry(0.045, 0.065, 0.85, 8),
        makeMaterial(0x5d5945),
        [position[0], position[1] + 0.42, position[2]],
    );
    pole.rotation.z = -0.05;

    const light = addMesh(
        scene,
        new THREE.BoxGeometry(0.28, 0.3, 0.28),
        new THREE.MeshStandardMaterial({
            color: 0xf3d78d,
            emissive: 0xe9bd58,
            emissiveIntensity: 0.8,
            roughness: 0.45,
        }),
        [position[0], position[1] + 0.94, position[2]],
    );
    light.rotation.y = Math.PI / 4;
}

function buildGarden(
    scene: THREE.Scene,
    growthPoints: number,
    plantedItems: string[],
    isWilted: boolean,
): THREE.Group[] {
    const stage = getGardenStage(growthPoints);
    const growthScale =
        0.65 + Math.log1p(Math.max(growthPoints, 0) / 150) * 0.95;

    scene.background = new THREE.Color(isWilted ? 0xd9d8c8 : 0xdce9d5);
    scene.fog = new THREE.Fog(isWilted ? 0xd9d8c8 : 0xdce9d5, 12, 25);

    scene.add(new THREE.HemisphereLight(0xf7f5e8, 0x77815e, 2.2));

    const sun = new THREE.DirectionalLight(0xfff0cf, 2.6);
    sun.position.set(-4, 8, 5);
    scene.add(sun);

    const ground = addMesh(
        scene,
        new THREE.PlaneGeometry(200, 200),
        makeMaterial(isWilted ? 0xb5b394 : 0xb9c99b),
        [0, -0.12, 0],
    );
    ground.rotation.x = -Math.PI / 2;

    const gardenBed = addMesh(
        scene,
        new THREE.BoxGeometry(6.7, 0.25, 4.7),
        makeMaterial(isWilted ? 0x89805f : 0x879b65),
        [0, 0.04, 0],
    );
    gardenBed.scale.set(1, 1, 0.9);

    addMesh(
        scene,
        new THREE.BoxGeometry(6.35, 0.08, 4.35),
        makeMaterial(isWilted ? 0x9b8666 : 0xa9bf83),
        [0, 0.205, 0],
    );

    const hill = addMesh(
        scene,
        new THREE.SphereGeometry(5, 24, 14),
        makeMaterial(isWilted ? 0xc2c4ac : 0xc7d7b1),
        [0, -3.4, -7],
    );
    hill.scale.set(2.5, 0.8, 0.4);

    addSteppingStones(scene);

    const plantPositions: [number, number, number][] = [
        [-1.8, 0.27, -0.6],
        [1.55, 0.27, -0.75],
        [-1.15, 0.27, 0.95],
        [1.25, 0.27, 1.05],
        [-0.1, 0.27, -1.25],
        [2.05, 0.27, 0.1],
        [-2.2, 0.27, 0.25],
    ];
    const naturalPlantPositions: [number, number, number][] = [
        [-2.3, 0.27, -1.35],
        [-0.8, 0.27, -1.5],
        [0.9, 0.27, -1.5],
        [2.25, 0.27, -1.15],
        [-2.3, 0.27, 1.05],
        [0, 0.27, 1.45],
        [2.25, 0.27, 1.05],
    ];
    const animatedPlants: THREE.Group[] = [];
    const naturalPlantCount = [1, 3, 5, 7][stage - 1];

    for (let index = 0; index < naturalPlantCount; index += 1) {
        const isTree = stage >= 3 && (index < 2 || (stage >= 4 && index === 4));
        const plantScale =
            growthScale * (stage === 1 ? 0.5 : stage === 2 ? 0.46 : 0.52);

        animatedPlants.push(
            addPlant(
                scene,
                naturalPlantPositions[index],
                plantScale,
                stage,
                isWilted,
                isTree,
            ),
        );
    }

    plantedItems.forEach((item, index) => {
        const position = plantPositions[index % plantPositions.length];

        if (item === 'pond') {
            addPond(scene, [position[0], 0.31, position[2]]);
            return;
        }

        if (item === 'stones') {
            addSteppingStones(scene);
            return;
        }

        if (item === 'lantern') {
            addLantern(scene, position);
            return;
        }

        const isTree = item === 'olive';
        const plant = addPlant(
            scene,
            position,
            growthScale * (item === 'terracotta' ? 0.72 : 0.86),
            stage,
            isWilted,
            isTree,
        );

        if (item === 'terracotta') {
            addMesh(
                plant,
                new THREE.CylinderGeometry(0.34, 0.26, 0.46, 12),
                makeMaterial(0xb96f4d),
                [0, 0.23, 0],
            );
            addMesh(
                plant,
                new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12),
                makeMaterial(0xd08b62),
                [0, 0.45, 0],
            );
        }

        animatedPlants.push(plant);
    });

    return animatedPlants;
}

export function mountGardenScene(
    container: HTMLDivElement,
    { growthPoints, plantedItems, compact = false, isWilted }: RendererOptions,
): () => void {
    const renderer = new THREE.WebGLRenderer({
        antialias: !compact,
        alpha: false,
        powerPreference: 'low-power',
    });
    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.75),
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.replaceChildren(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 300);
    const growthScale =
        0.65 + Math.log1p(Math.max(growthPoints, 0) / 150) * 0.95;
    const baseDistance = compact ? 9.8 : 8.6;
    const cameraDistance = baseDistance * Math.max(1, growthScale / 2.2);
    camera.position.set(0, cameraDistance * 0.59, cameraDistance);
    camera.lookAt(0, 0.65, 0);

    const animatedPlants = buildGarden(
        scene,
        growthPoints,
        plantedItems,
        isWilted,
    );

    const resize = () => {
        const { width, height } = container.getBoundingClientRect();

        if (width <= 0 || height <= 0) {
            return;
        }

        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    };

    const observer =
        typeof ResizeObserver === 'undefined'
            ? null
            : new ResizeObserver(resize);
    observer?.observe(container);
    if (observer === null) {
        window.addEventListener('resize', resize);
    }
    resize();

    let animationFrame = 0;
    const animate = (time: number) => {
        animatedPlants.forEach((plant, index) => {
            const sway = Math.sin(time * 0.0007 + index) * 0.018;
            plant.rotation.z = (isWilted ? -0.2 : 0) + sway;
        });

        renderer.render(scene, camera);
        animationFrame = window.requestAnimationFrame(animate);
    };

    animationFrame = window.requestAnimationFrame(animate);

    return () => {
        window.cancelAnimationFrame(animationFrame);
        observer?.disconnect();
        if (observer === null) {
            window.removeEventListener('resize', resize);
        }
        scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
                object.geometry.dispose();
                const materials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];
                materials.forEach((material) => material.dispose());
            }
        });
        renderer.dispose();
        container.replaceChildren();
    };
}
