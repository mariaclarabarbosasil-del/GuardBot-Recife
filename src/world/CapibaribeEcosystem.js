import * as THREE from 'three';
import { SharedAssets } from './SharedAssets.js';
import { dampAngle } from '../utils/math.js';
import { store } from '../state/store.js';

const _toTrash = new THREE.Vector3();

function createEcoBoatMesh() {
    const boat = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 });
    const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.75 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
    const conveyorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });

    // Cascos gêmeos de catamarã
    const pontoonGeo = new THREE.BoxGeometry(0.65, 0.42, 3.6);
    for (const px of [-0.95, 0.95]) {
        const pontoon = new THREE.Mesh(pontoonGeo, hullMat);
        pontoon.position.set(px, 0.22, 0);
        pontoon.castShadow = true;
        boat.add(pontoon);

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 3.64), accentMat);
        stripe.position.set(px, 0.32, 0);
        boat.add(stripe);
    }

    // Convés central
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 2.5), accentMat);
    deck.position.set(0, 0.44, -0.2);
    deck.castShadow = true;
    boat.add(deck);

    // Esteira frontal coletora de plásticos
    const conveyor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.12, 1.45), conveyorMat);
    conveyor.position.set(0, 0.26, 1.45);
    conveyor.rotation.x = 0.28;
    boat.add(conveyor);

    // Cesto de recicláveis coletados na popa
    const basket = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 0.55, 1.0),
        new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 })
    );
    basket.position.set(0, 0.78, -0.75);
    boat.add(basket);

    // Pilares e teto de painéis solares
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.15, 8);
    for (const [sx, sz] of [[-0.85, -1.1], [0.85, -1.1], [-0.85, 0.6], [0.85, 0.6]]) {
        const post = new THREE.Mesh(postGeo, frameMat);
        post.position.set(sx, 1.05, sz);
        boat.add(post);
    }

    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.08, 2.2), solarMat);
    solarPanel.position.set(0, 1.66, -0.25);
    solarPanel.castShadow = true;
    boat.add(solarPanel);

    const solarTrim = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.05, 2.26), accentMat);
    solarTrim.position.set(0, 1.62, -0.25);
    boat.add(solarTrim);

    // Farol/beacon LED no teto
    const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: 1.5
    });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
    beacon.position.set(0, 1.84, 0.55);
    boat.add(beacon);

    // Espuma/esteira na água atrás do barco
    const wakeMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const wake = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.25, 16, 1, 0, Math.PI), wakeMat);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = Math.PI;
    wake.position.set(0, 0.06, -1.9);
    boat.add(wake);

    boat.userData = { beaconMat, wake };
    return boat;
}

function createCapybaraMesh(scale = 1) {
    const capy = new THREE.Group();
    const furMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.9 });
    const darkFurMat = new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.92 });
    const eyeMat = SharedAssets.materials.humanEye;

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), furMat);
    body.scale.set(0.85, 0.85, 1.45);
    body.position.set(0, 0.46, 0);
    body.castShadow = true;
    capy.add(body);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.44), furMat);
    head.position.set(0, 0.68, 0.62);
    head.castShadow = true;
    capy.add(head);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.12), darkFurMat);
    nose.position.set(0, 0.64, 0.85);
    capy.add(nose);

    const earGeo = new THREE.SphereGeometry(0.06, 6, 6);
    for (const ex of [-0.14, 0.14]) {
        const ear = new THREE.Mesh(earGeo, darkFurMat);
        ear.position.set(ex, 0.84, 0.48);
        capy.add(ear);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
        eye.position.set(ex * 1.05, 0.74, 0.68);
        capy.add(eye);
    }

    const legGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.34, 8);
    for (const [lx, lz] of [[-0.2, 0.32], [0.2, 0.32], [-0.2, -0.32], [0.2, -0.32]]) {
        const leg = new THREE.Mesh(legGeo, darkFurMat);
        leg.position.set(lx, 0.17, lz);
        capy.add(leg);
    }

    capy.scale.setScalar(scale);
    return capy;
}

function createFloatingPlasticCluster() {
    const cluster = new THREE.Group();
    const { geometries: G, materials: M } = SharedAssets;

    const bag = new THREE.Mesh(G.trashBag, M.trashBag);
    bag.scale.set(0.95, 0.42, 0.9);
    bag.position.set(0, 0.08, 0);
    cluster.add(bag);

    const bottleMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    const bottle = new THREE.Mesh(G.bottleBody, bottleMat);
    bottle.rotation.z = Math.PI / 2;
    bottle.position.set(0.32, 0.08, 0.18);
    cluster.add(bottle);

    const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.56, 16),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    cluster.add(ring);

    return cluster;
}

export class CapibaribeEcosystem {
    constructor(scene, riverMesh, callbacks = {}) {
        this.scene = scene;
        this.riverMesh = riverMesh;
        this.cb = callbacks;

        this.boat = createEcoBoatMesh();
        this.boat.position.set(-22, 0.05, -36.2);
        this.boat.rotation.y = Math.PI / 2;
        this.scene.add(this.boat);

        this.floatingTrash = [];
        this.capybaras = [];
        this.patrolDir = 1;
        this.rainSpawnTimer = 0;

        this._spawnInitialTrash();
        this._buildCapybaras();
    }

    _spawnTrashAt(x, z) {
        const mesh = createFloatingPlasticCluster();
        mesh.position.set(x, 0.04, z);
        this.scene.add(mesh);
        this.floatingTrash.push({
            mesh,
            active: true,
            phase: Math.random() * Math.PI * 2,
            driftX: (Math.random() - 0.5) * 0.25
        });
    }

    _spawnInitialTrash() {
        const spots = [
            [-14, -35.8],
            [-4, -37.2],
            [7, -35.6],
            [18, -37.0],
            [26, -35.4],
            [-26, -37.4]
        ];
        for (const [x, z] of spots) {
            this._spawnTrashAt(x, z);
        }
    }

    _buildCapybaras() {
        const configs = [
            { x: -15.5, z: -30.3, rotY: 2.7, scale: 1.05, phase: 0.2 },
            { x: -13.9, z: -30.7, rotY: 3.4, scale: 0.62, phase: 1.5 }, // Filhote!
            { x: 14.8, z: -30.4, rotY: 2.9, scale: 1.0, phase: 2.8 }
        ];
        for (const c of configs) {
            const mesh = createCapybaraMesh(c.scale);
            mesh.position.set(c.x, 0.14, c.z);
            mesh.rotation.y = c.rotY;
            this.scene.add(mesh);
            this.capybaras.push({ mesh, baseY: 0.14, phase: c.phase });
        }
    }

    spawnStormDebris() {
        let reactivated = 0;
        for (const t of this.floatingTrash) {
            if (!t.active && reactivated < 4) {
                t.active = true;
                t.mesh.visible = true;
                t.mesh.position.set((Math.random() - 0.5) * 52, this.riverMesh.position.y + 0.04, -35.2 - Math.random() * 2.8);
                reactivated++;
            }
        }
    }

    reset() {
        const spots = [
            [-14, -35.8],
            [-4, -37.2],
            [7, -35.6],
            [18, -37.0],
            [26, -35.4],
            [-26, -37.4]
        ];
        this.floatingTrash.forEach((t, i) => {
            const [x, z] = spots[i % spots.length];
            t.active = true;
            t.mesh.visible = true;
            t.mesh.position.set(x, 0.04, z);
        });
        this.boat.position.set(-22, 0.05, -36.2);
        this.boat.rotation.y = Math.PI / 2;
    }

    update(dt, now) {
        const waterY = this.riverMesh ? this.riverMesh.position.y : 0;

        // Durante chuva forte, traz mais plásticos periodicamente pelo rio
        if (store.rainActive) {
            this.rainSpawnTimer += dt;
            if (this.rainSpawnTimer > 9.0) {
                this.rainSpawnTimer = 0;
                this.spawnStormDebris();
            }
        }

        // Busca o lixo flutuante mais próximo do Ecobarco
        let nearest = null;
        let minDistSq = Infinity;
        let activeTrashCount = 0;

        for (const t of this.floatingTrash) {
            if (!t.active) continue;
            activeTrashCount++;
            t.mesh.position.y = waterY + 0.05 + Math.sin(now * 2.3 + t.phase) * 0.04;
            t.mesh.rotation.y += dt * 0.4;

            const dx = t.mesh.position.x - this.boat.position.x;
            const dz = t.mesh.position.z - this.boat.position.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < minDistSq) {
                minDistSq = dSq;
                nearest = t;
            }
        }

        // Navegação autônoma do Ecobarco
        const boatSpeed = nearest ? 4.4 : 2.6;
        if (nearest) {
            _toTrash.set(
                nearest.mesh.position.x - this.boat.position.x,
                0,
                nearest.mesh.position.z - this.boat.position.z
            );
            const dist = _toTrash.length();
            if (dist < 1.55) {
                nearest.active = false;
                nearest.mesh.visible = false;
                store.stats.riverCleaned++;
                this.cb.onRiverCleaned?.(store.stats.riverCleaned);
            } else {
                _toTrash.divideScalar(dist);
                this.boat.position.x += _toTrash.x * boatSpeed * dt;
                this.boat.position.z += _toTrash.z * boatSpeed * dt;
                const ang = Math.atan2(_toTrash.x, _toTrash.z);
                this.boat.rotation.y = dampAngle(this.boat.rotation.y, ang, 3.2, dt);
            }
        } else {
            // Patrulha tranquila sob a Ponte do Capibaribe quando o rio está limpo
            this.boat.position.x += this.patrolDir * boatSpeed * dt;
            if (this.boat.position.x > 30) this.patrolDir = -1;
            if (this.boat.position.x < -30) this.patrolDir = 1;
            const targetZ = -36.4 + Math.sin(now * 0.4) * 0.8;
            this.boat.position.z += (targetZ - this.boat.position.z) * dt;
            const ang = this.patrolDir > 0 ? Math.PI / 2 : -Math.PI / 2;
            this.boat.rotation.y = dampAngle(this.boat.rotation.y, ang, 2.5, dt);
        }

        // Flutuação e balanço realista do Ecobarco na maré
        this.boat.position.y = waterY + 0.04 + Math.sin(now * 2.1) * 0.045;
        this.boat.rotation.z = Math.sin(now * 1.8) * 0.04;
        this.boat.rotation.x = Math.cos(now * 1.5) * 0.025;
        this.boat.userData.beaconMat.emissiveIntensity = 1.0 + Math.sin(now * 5.0) * 0.7;
        const wakeScale = 0.85 + Math.sin(now * 8.0) * 0.15;
        this.boat.userData.wake.scale.setScalar(wakeScale);

        // Capivaras 3D na margem: pulam felizes quando o Capibaribe está limpo!
        const riverIsClean = activeTrashCount <= 2;
        for (const capy of this.capybaras) {
            if (riverIsClean) {
                capy.mesh.position.y = capy.baseY + Math.abs(Math.sin(now * 4.2 + capy.phase)) * 0.24;
                capy.mesh.rotation.x = Math.sin(now * 4.2 + capy.phase) * 0.08;
            } else {
                capy.mesh.position.y = capy.baseY;
                capy.mesh.rotation.x = Math.sin(now * 1.6 + capy.phase) * 0.04;
            }
        }
    }
}
