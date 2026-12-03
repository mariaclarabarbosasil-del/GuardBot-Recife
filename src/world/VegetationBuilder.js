import * as THREE from 'three';
import { SharedAssets } from './SharedAssets.js';
import { freezeStaticSubtree } from '../utils/dispose.js';
import { store } from '../state/store.js';

const PALM_SEG_GEOS = Array.from({ length: 6 }, (_, i) =>
    new THREE.CylinderGeometry(0.14 - i * 0.012, 0.17 - i * 0.012, 0.92, 8)
);

const TREE_CANOPY_BLOBS = [
    { ox: 0, oy: 2.7, oz: 0, geo: new THREE.DodecahedronGeometry(1.25, 1) },
    { ox: 0.7, oy: 2.3, oz: 0.4, geo: new THREE.DodecahedronGeometry(0.85, 1) },
    { ox: -0.7, oy: 2.35, oz: -0.35, geo: new THREE.DodecahedronGeometry(0.9, 1) },
    { ox: 0.2, oy: 2.4, oz: -0.7, geo: new THREE.DodecahedronGeometry(0.8, 1) }
];

const canopyMatCache = new Map();
function getCanopyMaterial(hex) {
    if (!canopyMatCache.has(hex)) {
        canopyMatCache.set(hex, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.78 }));
    }
    return canopyMatCache.get(hex);
}

export function buildVegetation(scene) {
    const palmCrowns = [];
    const occludableTrees = [];
    const bushesGroup = new THREE.Group();
    const { geometries: G, materials: M } = SharedAssets;

    const addPalmTree = (x, z, scale = 1) => {
        const palm = new THREE.Group();
        const trunkGroup = new THREE.Group();

        for (let i = 0; i < 6; i++) {
            const seg = new THREE.Mesh(PALM_SEG_GEOS[i], M.palmTrunk);
            seg.position.set(Math.sin(i * 0.22) * 0.12, 0.45 + i * 0.85, 0);
            seg.rotation.z = -0.04 * i;
            seg.castShadow = true;
            trunkGroup.add(seg);
        }
        palm.add(trunkGroup);

        const crown = new THREE.Group();
        crown.position.set(0.18, 5.2, 0);
        for (let i = 0; i < 7; i++) {
            const angle = (i / 7) * Math.PI * 2;
            const frond = new THREE.Mesh(G.palmFrond, M.palmFrond);
            frond.scale.set(0.45, 1, 0.15);
            frond.position.set(Math.cos(angle) * 0.95, 0.15, Math.sin(angle) * 0.95);
            frond.rotation.z = Math.PI / 2.25;
            frond.rotation.y = -angle;
            frond.castShadow = true;
            crown.add(frond);
        }
        for (let i = 0; i < 3; i++) {
            const c = new THREE.Mesh(G.coconut, M.coconut);
            c.position.set(Math.cos(i * 2.1) * 0.22, -0.15, Math.sin(i * 2.1) * 0.22);
            crown.add(c);
        }
        palm.add(crown);

        palm.position.set(x, 0.1, z);
        palm.scale.setScalar(scale);
        scene.add(palm);
        freezeStaticSubtree(trunkGroup);

        palmCrowns.push({ crown, phase: Math.random() * Math.PI * 2 });
        occludableTrees.push(palm);
    };

    const addUrbanTree = (x, z, canopyColor = 0x16a34a, scale = 1) => {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(G.treeTrunk, M.treeTrunk);
        trunk.position.y = 1.1;
        trunk.castShadow = true;
        tree.add(trunk);

        const canopyMat = getCanopyMaterial(canopyColor);
        for (const { ox, oy, oz, geo } of TREE_CANOPY_BLOBS) {
            const blob = new THREE.Mesh(geo, canopyMat);
            blob.position.set(ox, oy, oz);
            blob.castShadow = true;
            tree.add(blob);
        }
        tree.position.set(x, 0.1, z);
        tree.scale.setScalar(scale);
        scene.add(tree);
        freezeStaticSubtree(tree);
        occludableTrees.push(tree);
    };

    const addBush = (x, z, flowerColor = null) => {
        const g = new THREE.Group();
        const base = new THREE.Mesh(G.bushBase, M.bushGreen);
        base.scale.set(1.3, 0.75, 1.1);
        base.position.y = 0.35;
        base.castShadow = true;
        g.add(base);

        if (flowerColor) {
            const fMat = getCanopyMaterial(flowerColor);
            for (let i = 0; i < 5; i++) {
                const fl = new THREE.Mesh(G.bushFlower, fMat);
                fl.position.set(
                    (Math.random() - 0.5) * 0.7,
                    0.52 + Math.random() * 0.18,
                    (Math.random() - 0.5) * 0.6
                );
                g.add(fl);
            }
        }
        g.position.set(x, 0.1, z);
        bushesGroup.add(g);
    };

    for (const px of [-34.5, -19.5, -12.0, 14.0, 24.5, 30.5]) {
        addPalmTree(px, 9.0, 0.86);
        addPalmTree(px, -19.8, 0.90);
    }
    for (const px of [-32, -20, -9, 9, 20, 32]) {
        addPalmTree(px, -31.0, 1.12);
    }

    addUrbanTree(-10.2, -1.2, 0xfacc15, 0.95);
    addUrbanTree(13.2, -1.5, 0x16a34a, 0.95);
    addUrbanTree(24.5, 1.2, 0xf472b6, 1.0);
    addUrbanTree(-14.5, 17.5, 0x16a34a, 1.05);
    addUrbanTree(-19.0, 17.2, 0xfacc15, 0.95);
    addUrbanTree(-22.5, 19.2, 0x15803d, 1.0);
    addUrbanTree(24.5, 17.8, 0x16a34a, 0.95);
    addUrbanTree(-14.5, -12.0, 0xf472b6, 0.95);
    addUrbanTree(24.8, -12.0, 0x16a34a, 1.0);

    const bushCoords = [
        [-10.2, 3.6, 0xf43f5e],
        [13.5, 3.6, 0xfacc15],
        [23.8, 3.6, 0xec4899],
        [-11.0, 14.2, 0xfacc15],
        [13.5, 14.2, 0xf43f5e],
        [-1.0, -9.2, 0xf472b6],
        [10.0, -9.2, 0xfacc15]
    ];
    for (const [bx, bz, col] of bushCoords) {
        addBush(bx, bz, col);
    }

    scene.add(bushesGroup);
    freezeStaticSubtree(bushesGroup);

    return {
        palmCrowns,
        occludableTrees,
        updateWind(now) {
            const windAmp = 1 + store.rainBlend * 1.4;
            for (const p of palmCrowns) {
                p.crown.rotation.z = Math.sin(now * (1.4 * windAmp) + p.phase) * 0.05 * windAmp;
                p.crown.rotation.x = Math.cos(now * (1.1 * windAmp) + p.phase) * 0.03 * windAmp;
            }
        }
    };
}
