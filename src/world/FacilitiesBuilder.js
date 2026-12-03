import * as THREE from 'three';
import { USF_BAYS, ECOPONTO_CENTER, HELIPAD_POS } from '../config/constants.js';
import { SharedAssets } from './SharedAssets.js';
import { makeSignTexture } from '../utils/textures.js';
import { freezeStaticSubtree } from '../utils/dispose.js';

function makeHelipadTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(128, 128, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 116px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', 128, 134);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

export function buildFacilities(scene) {
    const staticFacilities = new THREE.Group();

    // 1. Posto ACS Recife • USF
    const usf = new THREE.Group();
    usf.position.set(-20.6, 0.13, -0.6);

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(11.4, 3.9, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    body.position.y = 1.95;
    body.castShadow = true;
    body.receiveShadow = true;
    usf.add(body);

    const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(11.55, 0.65, 5.3),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    stripe.position.y = 3.55;
    usf.add(stripe);

    const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(11.0, 0.22, 2.8),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })
    );
    canopy.position.set(0, 3.1, 3.8);
    canopy.castShadow = true;
    usf.add(canopy);

    const pilGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.1, 10);
    const pilMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4 });
    for (const px of [-5.1, 5.1]) {
        const pil = new THREE.Mesh(pilGeo, pilMat);
        pil.position.set(px, 1.55, 5.0);
        pil.castShadow = true;
        usf.add(pil);
    }

    const crossMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.55 });
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.16), crossMat);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 0.16), crossMat);
    crossV.position.set(-3.9, 2.2, 2.66);
    crossH.position.set(-3.9, 2.2, 2.66);
    usf.add(crossV, crossH);

    const usfSignTex = makeSignTexture({
        bgColor: '#0f172a',
        borderColor: '#38bdf8',
        title: 'POSTO ACS RECIFE • USF',
        subtitle: 'BASE DOS ROBÔS & DRONES LIDAR',
        subtitleColor: '#34d399'
    });
    const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, 1.45),
        new THREE.MeshBasicMaterial({ map: usfSignTex })
    );
    signMesh.position.set(0.8, 4.65, 2.62);
    usf.add(signMesh);

    const door = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.3, 0.12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.4 })
    );
    door.position.set(0.6, 1.15, 2.62);
    usf.add(door);

    // Heliponto de Drones no teto do Posto USF
    const helipadBase = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.14, 3.8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.35 })
    );
    helipadBase.position.set(0, 3.96, 0);
    usf.add(helipadBase);

    const helipadMark = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 3.2),
        new THREE.MeshBasicMaterial({ map: makeHelipadTexture() })
    );
    helipadMark.rotation.x = -Math.PI / 2;
    helipadMark.position.set(0, 4.04, 0);
    usf.add(helipadMark);

    const helipadLedMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.5
    });
    const ledGeo = new THREE.SphereGeometry(0.09, 8, 8);
    for (const [lx, lz] of [[-2.4, -1.7], [2.4, -1.7], [-2.4, 1.7], [2.4, 1.7]]) {
        const led = new THREE.Mesh(ledGeo, helipadLedMat);
        led.position.set(lx, 4.08, lz);
        usf.add(led);
    }

    const bayPadGeo = new THREE.PlaneGeometry(1.75, 1.75);
    const bayPadMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const bayRingGeo = new THREE.RingGeometry(0.62, 0.72, 24);
    const bayRingMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });

    for (const bay of USF_BAYS) {
        const pad = new THREE.Mesh(bayPadGeo, bayPadMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(bay.x, 0.15, bay.z);
        staticFacilities.add(pad);

        const ring = new THREE.Mesh(bayRingGeo, bayRingMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(bay.x, 0.16, bay.z);
        staticFacilities.add(ring);
    }
    staticFacilities.add(usf);

    // 2. Ecoponto de Coleta Seletiva
    const eco = new THREE.Group();
    eco.position.copy(ECOPONTO_CENTER);

    const deck = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.14, 4.6),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.85 })
    );
    deck.position.y = 0.07;
    deck.receiveShadow = true;
    eco.add(deck);

    const roof = new THREE.Mesh(
        new THREE.BoxGeometry(7.0, 0.18, 3.6),
        new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.45 })
    );
    roof.position.set(0, 3.05, -0.3);
    roof.castShadow = true;
    eco.add(roof);

    const ecoPostGeo = new THREE.CylinderGeometry(0.09, 0.09, 3.0, 8);
    const ecoPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 });
    for (const [px, pz] of [[-3.2, -1.9], [3.2, -1.9], [-3.2, 1.25], [3.2, 1.25]]) {
        const p = new THREE.Mesh(ecoPostGeo, ecoPostMat);
        p.position.set(px, 1.5, pz);
        p.castShadow = true;
        eco.add(p);
    }

    const ecoSignTex = makeSignTexture({
        bgColor: '#064e3b',
        borderColor: '#34d399',
        title: '♻️ ECOPONTO RECIFE',
        subtitle: 'COLETA SELETIVA & PNEUS',
        subtitleColor: '#fde047'
    });
    const ecoSign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.2),
        new THREE.MeshBasicMaterial({ map: ecoSignTex })
    );
    ecoSign.position.set(0, 3.72, 1.48);
    eco.add(ecoSign);

    const binBoxGeo = new THREE.BoxGeometry(0.95, 1.15, 0.95);
    const binLidGeo = new THREE.BoxGeometry(1.02, 0.16, 1.02);
    const binLidMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });

    const bins = [
        { x: -2.4, color: 0x2563eb },
        { x: -1.15, color: 0xdc2626 },
        { x: 0.1, color: 0x16a34a },
        { x: 1.35, color: 0xeab308 }
    ];
    for (const b of bins) {
        const box = new THREE.Mesh(
            binBoxGeo,
            new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.45 })
        );
        box.position.set(b.x, 0.72, -0.45);
        box.castShadow = true;
        eco.add(box);

        const lid = new THREE.Mesh(binLidGeo, binLidMat);
        lid.position.set(b.x, 1.36, -0.45);
        eco.add(lid);
    }

    const tireBay = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.12, 1.45),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
    );
    tireBay.position.set(2.55, 0.2, -0.35);
    eco.add(tireBay);

    const dropRing = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.82, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    dropRing.rotation.x = -Math.PI / 2;
    dropRing.position.set(0, 0.16, 3.05);
    eco.add(dropRing);

    staticFacilities.add(eco);
    scene.add(staticFacilities);
    freezeStaticSubtree(staticFacilities);

    // Grupo dinâmico separado para pneus depositados (compartilha geometria e material — zero leak de VRAM!)
    const depositedGroup = new THREE.Group();
    depositedGroup.position.set(ECOPONTO_CENTER.x + 2.55, ECOPONTO_CENTER.y + 0.28, ECOPONTO_CENTER.z - 0.35);
    scene.add(depositedGroup);

    let depositCount = 0;

    return {
        helipadPos: HELIPAD_POS,
        updateHelipad(now) {
            helipadLedMat.emissiveIntensity = 1.0 + Math.sin(now * 4.5) * 0.8;
        },
        addDepositedTire() {
            const idx = depositCount++;
            const tire = new THREE.Mesh(SharedAssets.geometries.tire, SharedAssets.materials.tireRubber);
            tire.rotation.x = Math.PI / 2;
            const stackY = (idx % 4) * 0.22 + 0.11;
            const offsetX = Math.floor(idx / 4) * 0.55 - 0.15;
            tire.position.set(offsetX, stackY, 0);
            tire.castShadow = true;
            depositedGroup.add(tire);
        },
        clearDepositedTires() {
            while (depositedGroup.children.length > 0) {
                const mesh = depositedGroup.children[0];
                depositedGroup.remove(mesh);
                if (typeof mesh.dispose === 'function') mesh.dispose();
            }
            depositCount = 0;
        }
    };
}
