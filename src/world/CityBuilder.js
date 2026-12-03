import * as THREE from 'three';
import { SharedAssets } from './SharedAssets.js';
import { makeAsphaltTexture, makeSidewalkTexture, makeBuildingTexture } from '../utils/textures.js';
import { freezeStaticSubtree } from '../utils/dispose.js';

function createStormDrain(x, z, facingDir = 1) {
    const drain = new THREE.Group();
    const { geometries: G, materials: M } = SharedAssets;

    const frame = new THREE.Mesh(G.drainFrame, M.drainFrame);
    frame.position.y = 0.025;
    drain.add(frame);

    const cavity = new THREE.Mesh(G.drainCavity, M.drainCavity);
    cavity.rotation.x = -Math.PI / 2;
    cavity.position.y = 0.052;
    drain.add(cavity);

    for (let i = -4; i <= 4; i++) {
        const bar = new THREE.Mesh(G.drainBar, M.drainBar);
        bar.position.set(i * 0.1, 0.056, 0);
        drain.add(bar);
    }

    const curbSlot = new THREE.Mesh(G.drainCurbSlot, M.drainSlot);
    curbSlot.position.set(0, 0.07, -0.26 * facingDir);
    drain.add(curbSlot);

    drain.position.set(x, 0.0, z);
    return drain;
}

function createStreetLamp(x, z, armDirZ, addPointLight, streetLightRefs) {
    const g = new THREE.Group();
    const { geometries: G, materials: M } = SharedAssets;

    const pole = new THREE.Mesh(G.lampPole, M.lampPole);
    pole.position.y = 2.45;
    pole.castShadow = true;
    g.add(pole);

    const arm = new THREE.Mesh(G.lampArm, M.lampPole);
    arm.position.set(0, 4.82, 0.52 * armDirZ);
    g.add(arm);

    const housing = new THREE.Mesh(G.lampHousing, M.lampHousing);
    housing.position.set(0, 4.84, 1.02 * armDirZ);
    g.add(housing);

    const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde047,
        emissiveIntensity: 0.2
    });
    const bulb = new THREE.Mesh(G.lampBulb, bulbMat);
    bulb.position.set(0, 4.77, 1.02 * armDirZ);
    g.add(bulb);

    const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
    const cone = new THREE.Mesh(G.lampCone, coneMat);
    cone.position.set(0, 2.45, 1.02 * armDirZ);
    g.add(cone);

    let pLight = null;
    if (addPointLight) {
        pLight = new THREE.PointLight(0xfde68a, 0, 18, 2);
        pLight.position.set(0, 4.4, 1.02 * armDirZ);
        g.add(pLight);
    }

    g.position.set(x, 0.05, z);
    streetLightRefs.push({ bulbMat, coneMat, pLight });
    return g;
}

function buildCapibaribeBridge(roadMaterials, streetLightRefs) {
    const bridge = new THREE.Group();
    bridge.position.set(0, 0, -42.5);

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
    const archMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.25 });
    const deckRoadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.4 });
    roadMaterials.push(deckRoadMat);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(88, 0.75, 5.2), concreteMat);
    deck.position.y = 3.1;
    deck.castShadow = true;
    deck.receiveShadow = true;
    bridge.add(deck);

    const bridgeAsphalt = new THREE.Mesh(new THREE.PlaneGeometry(88, 4.0), deckRoadMat);
    bridgeAsphalt.rotation.x = -Math.PI / 2;
    bridgeAsphalt.position.y = 3.5;
    bridge.add(bridgeAsphalt);

    const railGeo = new THREE.BoxGeometry(88, 0.14, 0.12);
    for (const rz of [-2.45, 2.45]) {
        const railTop = new THREE.Mesh(railGeo, railMat);
        railTop.position.set(0, 4.15, rz);
        bridge.add(railTop);
    }

    const pierGeo = new THREE.BoxGeometry(1.7, 3.6, 5.6);
    for (const px of [-32, -16, 0, 16, 32]) {
        const pier = new THREE.Mesh(pierGeo, concreteMat);
        pier.position.set(px, 1.35, 0);
        pier.castShadow = true;
        bridge.add(pier);
    }

    const beamGeo = new THREE.BoxGeometry(0.32, 0.28, 4.8);
    for (const spanCenterX of [-24, 0, 24]) {
        for (const az of [-2.35, 2.35]) {
            const curve = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(spanCenterX - 11.2, 3.4, az),
                new THREE.Vector3(spanCenterX, 13.8, az),
                new THREE.Vector3(spanCenterX + 11.2, 3.4, az)
            );
            const archGeo = new THREE.TubeGeometry(curve, 24, 0.32, 10, false);
            const archMesh = new THREE.Mesh(archGeo, archMat);
            archMesh.castShadow = true;
            bridge.add(archMesh);

            for (let s = 1; s <= 7; s++) {
                const t = s / 8;
                const pt = curve.getPoint(t);
                const h = pt.y - 3.45;
                if (h > 0.3) {
                    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 6), railMat);
                    cable.position.set(pt.x, 3.45 + h / 2, az);
                    bridge.add(cable);
                }
            }
        }

        for (const bx of [-4.5, 0, 4.5]) {
            const yArc = 8.45 - Math.abs(bx) * 0.25;
            const beam = new THREE.Mesh(beamGeo, archMat);
            beam.position.set(spanCenterX + bx, yArc, 0);
            bridge.add(beam);
        }
    }

    const bPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.6, 8);
    const bBulbGeo = new THREE.SphereGeometry(0.22, 10, 10);
    const bGlowGeo = new THREE.SphereGeometry(0.85, 10, 10);

    for (const lx of [-30, -18, -6, 6, 18, 30]) {
        const bPole = new THREE.Mesh(bPoleGeo, railMat);
        bPole.position.set(lx, 4.75, 2.35);
        bridge.add(bPole);

        const bBulbMat = new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            emissive: 0xfde047,
            emissiveIntensity: 0.25
        });
        const bBulb = new THREE.Mesh(bBulbGeo, bBulbMat);
        bBulb.position.set(lx, 6.15, 2.35);
        bridge.add(bBulb);

        const bGlowMat = new THREE.MeshBasicMaterial({
            color: 0xfef08a,
            transparent: true,
            opacity: 0.0,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        const bGlow = new THREE.Mesh(bGlowGeo, bGlowMat);
        bGlow.position.set(lx, 6.15, 2.35);
        bridge.add(bGlow);

        streetLightRefs.push({ bulbMat: bBulbMat, coneMat: bGlowMat, pLight: null });
    }

    return bridge;
}

export function buildCityInfrastructure(scene, maxAnisotropy = 4) {
    const cityGroup = new THREE.Group();
    const roadMaterials = [];
    const streetLightRefs = [];

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 135),
        new THREE.MeshStandardMaterial({ color: 0x86efac, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    cityGroup.add(ground);

    const sidewalkMat = new THREE.MeshStandardMaterial({
        map: makeSidewalkTexture(32, 6, maxAnisotropy),
        roughness: 0.85
    });

    const blocks = [
        { x: -1, z: 0.4, w: 74, d: 8.6 },
        { x: 2, z: 17.5, w: 68, d: 8.6 },
        { x: 2, z: -12.1, w: 68, d: 8.6 },
        { x: 2, z: -26.5, w: 76, d: 5.5 }
    ];
    for (const b of blocks) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.14, b.d), sidewalkMat);
        mesh.position.set(b.x, 0.06, b.z);
        mesh.receiveShadow = true;
        cityGroup.add(mesh);
    }

    const sharedAsphaltTex = makeAsphaltTexture(15, 1, maxAnisotropy);
    const medianMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.9 });

    // 1) Avenida Principal (z = 9.0)
    const mainAveMat = new THREE.MeshStandardMaterial({ map: sharedAsphaltTex, roughness: 0.82 });
    roadMaterials.push(mainAveMat);
    const mainAve = new THREE.Mesh(new THREE.PlaneGeometry(88, 8.6), mainAveMat);
    mainAve.rotation.x = -Math.PI / 2;
    mainAve.position.set(0, 0.01, 9.0);
    mainAve.receiveShadow = true;
    cityGroup.add(mainAve);

    const median1 = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 1.0), medianMat);
    median1.position.set(0, 0.08, 9.0);
    median1.receiveShadow = true;
    cityGroup.add(median1);

    // 2) Rua Residencial Secundária (z = -5.8)
    const resStreetMat = new THREE.MeshStandardMaterial({ map: sharedAsphaltTex, roughness: 0.85 });
    roadMaterials.push(resStreetMat);
    const resStreet = new THREE.Mesh(new THREE.PlaneGeometry(82, 4.4), resStreetMat);
    resStreet.rotation.x = -Math.PI / 2;
    resStreet.position.set(0, 0.01, -5.8);
    resStreet.receiveShadow = true;
    cityGroup.add(resStreet);

    const crossMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    roadMaterials.push(crossMat);
    const crossGeo = new THREE.PlaneGeometry(3.6, 15.0);
    for (const tx of [-12.5, 11.2]) {
        const crossRoad = new THREE.Mesh(crossGeo, crossMat);
        crossRoad.rotation.x = -Math.PI / 2;
        crossRoad.position.set(tx, 0.015, 1.5);
        crossRoad.receiveShadow = true;
        cityGroup.add(crossRoad);
    }

    // 3) Avenida Beira-Rio / Norte (z = -19.8)
    const northAveMat = new THREE.MeshStandardMaterial({ map: sharedAsphaltTex, roughness: 0.82 });
    roadMaterials.push(northAveMat);
    const northAve = new THREE.Mesh(new THREE.PlaneGeometry(88, 7.6), northAveMat);
    northAve.rotation.x = -Math.PI / 2;
    northAve.position.set(0, 0.01, -19.8);
    northAve.receiveShadow = true;
    cityGroup.add(northAve);

    const median2 = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 0.9), medianMat);
    median2.position.set(0, 0.08, -19.8);
    median2.receiveShadow = true;
    cityGroup.add(median2);

    // Bueiros pluviais
    for (const dx of [-28, -16, -2, 10, 22]) {
        cityGroup.add(createStormDrain(dx, 5.02, 1));
        cityGroup.add(createStormDrain(dx + 3, 12.98, -1));
        cityGroup.add(createStormDrain(dx, -16.28, -1));
    }

    // Faixas de pedestres compartilhando geometria e material
    for (const cx of [-12.5, -1.0, 11.2]) {
        for (let i = -3; i <= 3; i++) {
            const s = new THREE.Mesh(SharedAssets.geometries.crosswalkStripe, SharedAssets.materials.crosswalkStripe);
            s.rotation.x = -Math.PI / 2;
            s.position.set(cx, 0.025, 9.0 + i * 0.95);
            cityGroup.add(s);
        }
    }

    // Rio Capibaribe
    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(160, 28, 24, 8),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.35 })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(0, -0.01, -43);
    cityGroup.add(riverMesh);

    // Ponte estilizada sobre o Rio Capibaribe
    cityGroup.add(buildCapibaribeBridge(roadMaterials, streetLightRefs));

    // Skyline de Edifícios de Recife
    const buildingConfigs = [
        { x: -28, h: 16, w: 6.5, d: 5.5, color: '#e2e8f0' },
        { x: -19, h: 21, w: 6.8, d: 5.8, color: '#f1f5f9' },
        { x: -10.5, h: 17, w: 6.0, d: 5.4, color: '#fef3c7' },
        { x: 10.5, h: 23, w: 6.8, d: 5.8, color: '#e0f2fe' },
        { x: 19.5, h: 19, w: 6.6, d: 5.5, color: '#f8fafc' },
        { x: 28.5, h: 16, w: 6.5, d: 5.5, color: '#fce7f3' }
    ];
    const bldgTankGeo = new THREE.CylinderGeometry(0.95, 0.85, 1.3, 14);
    const bldgTankMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 });

    for (const cfg of buildingConfigs) {
        const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d),
            new THREE.MeshStandardMaterial({ map: makeBuildingTexture(cfg.color), roughness: 0.45 })
        );
        bldg.position.set(cfg.x, cfg.h / 2 + 0.1, -27.2);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        cityGroup.add(bldg);

        const tank = new THREE.Mesh(bldgTankGeo, bldgTankMat);
        tank.position.set(cfg.x, cfg.h + 0.75, -27.2);
        cityGroup.add(tank);
    }

    // Postes de iluminação
    [-26, -10, 2, 14, 24].forEach((lx, idx) => {
        cityGroup.add(createStreetLamp(lx, 4.72, 1, idx % 2 === 0, streetLightRefs));
        cityGroup.add(createStreetLamp(lx + 4, 13.28, -1, idx === 1 || idx === 3, streetLightRefs));
    });
    for (const lx of [-24, -8, 8, 24]) {
        cityGroup.add(createStreetLamp(lx, -16.1, -1, false, streetLightRefs));
    }

    scene.add(cityGroup);
    freezeStaticSubtree(cityGroup);

    return { roadMaterials, streetLightRefs };
}
