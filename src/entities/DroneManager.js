import * as THREE from 'three';
import { DRONE_CONFIGS } from '../config/constants.js';
import { dampAngle } from '../utils/math.js';
import { store } from '../state/store.js';

const _toTarget = new THREE.Vector3();

function createLidarBeamMaterial(colorHex) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0 },
            uColor: { value: new THREE.Color(colorHex) },
            uIntensity: { value: 0.9 }
        },
        vertexShader: /* glsl */ `
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;
            void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mvPos.xyz;
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uTime;
            uniform vec3 uColor;
            uniform float uIntensity;
            varying vec2 vUv;
            varying vec3 vNormal;
            varying vec3 vViewPos;

            void main() {
                // Varredura laser descendente + grade holográfica LiDAR
                float scanWave = smoothstep(0.55, 1.0, sin(vUv.y * 28.0 + uTime * 7.5) * 0.5 + 0.5);
                float grid = smoothstep(0.86, 1.0, abs(sin(vUv.x * 37.699)));
                float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
                float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), 1.4);

                float alpha = (0.14 + scanWave * 0.36 + grid * 0.16 + fresnel * 0.22) * verticalFade * uIntensity;
                gl_FragColor = vec4(uColor * (1.1 + scanWave * 0.8), alpha);
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}

function createDroneMesh(cfg) {
    const root = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: cfg.accent, emissive: cfg.accent, emissiveIntensity: 0.7 });
    const armMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
    const rotorMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.74), hullMat);
    core.castShadow = true;
    root.add(core);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.46), trimMat);
    canopy.position.set(0, 0.12, 0.04);
    root.add(canopy);

    // Gimbal LiDAR frontal/inferior
    const gimbal = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 })
    );
    gimbal.position.set(0, -0.14, 0.2);
    root.add(gimbal);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), trimMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, -0.14, 0.3);
    root.add(lens);

    // 4 braços + hélices giratórias
    const rotors = [];
    const armGeo = new THREE.BoxGeometry(0.88, 0.05, 0.07);
    const rotorGeo = new THREE.RingGeometry(0.06, 0.32, 16);
    const bladeGeo = new THREE.BoxGeometry(0.56, 0.018, 0.055);
    const bladeMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });

    const armAngles = [Math.PI / 4, -Math.PI / 4, (3 * Math.PI) / 4, -(3 * Math.PI) / 4];
    armAngles.forEach(ang => {
        const arm = new THREE.Mesh(armGeo, armMat);
        arm.rotation.y = ang;
        arm.position.set(Math.cos(ang) * 0.32, 0.02, Math.sin(ang) * 0.32);
        root.add(arm);

        const rotorPivot = new THREE.Group();
        rotorPivot.position.set(Math.cos(ang) * 0.68, 0.09, Math.sin(ang) * 0.68);

        const disc = new THREE.Mesh(rotorGeo, rotorMat);
        disc.rotation.x = -Math.PI / 2;
        rotorPivot.add(disc);

        const blade = new THREE.Mesh(bladeGeo, bladeMat);
        rotorPivot.add(blade);

        root.add(rotorPivot);
        rotors.push(rotorPivot);
    });

    // Cone volumétrico LiDAR (shader customizado GLSL)
    const lidarMat = createLidarBeamMaterial(cfg.accent);
    const lidarCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.2, 24, 1, true), lidarMat);
    lidarCone.position.set(0, -4.25, 0);
    lidarCone.visible = false;
    root.add(lidarCone);

    // Anel holográfico projetado no chão/telhado durante varredura
    const groundRingMat = new THREE.MeshBasicMaterial({
        color: cfg.accent,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const groundRing = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.05, 28), groundRingMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.visible = false;

    return { root, rotors, lidarCone, lidarMat, groundRing };
}

export class DroneManager {
    constructor(scene, interactionManager, callbacks = {}) {
        this.scene = scene;
        this.cb = callbacks;
        this.patrolEnabled = true;

        this.drones = DRONE_CONFIGS.map((cfg, idx) => {
            const parts = createDroneMesh(cfg);
            parts.root.position.set(cfg.homePos.x, cfg.homePos.y, cfg.homePos.z);
            scene.add(parts.root);
            scene.add(parts.groundRing);

            if (interactionManager) {
                interactionManager.registerPickable(parts.root, { type: 'drone', droneIndex: idx });
            }

            return {
                id: cfg.id,
                name: cfg.name,
                accent: cfg.accent,
                homePos: new THREE.Vector3(cfg.homePos.x, cfg.homePos.y, cfg.homePos.z),
                cruiseAltitude: cfg.cruiseAltitude,
                mesh: parts.root,
                rotors: parts.rotors,
                lidarCone: parts.lidarCone,
                lidarMat: parts.lidarMat,
                groundRing: parts.groundRing,
                state: idx === 0 ? 'patrol' : 'parked', // Águia-01 já decola em patrulha automática
                targetStationIndex: idx * 3,
                scanTimer: 0,
                speed: 7.4,
                statusText: idx === 0 ? 'Decolando para varredura LiDAR' : 'No Heliponto USF'
            };
        });
    }

    toggleSwarmPatrol() {
        const anyActive = this.drones.some(d => d.state !== 'parked' && d.state !== 'returning');
        if (anyActive && this.drones.every(d => d.state !== 'parked')) {
            // Recolhe todos os drones ao heliponto
            for (const d of this.drones) {
                d.state = 'returning';
                d.lidarCone.visible = false;
                d.groundRing.visible = false;
                d.statusText = 'Retornando ao Heliponto USF';
            }
            this.cb.onToast?.('🛬 Drones LiDAR retornando ao Heliponto do Posto USF.');
            return false;
        }

        // Lança o enxame completo (Águia-01 e Águia-02)
        this.drones.forEach((d, idx) => {
            d.state = 'patrol';
            d.scanTimer = 0;
            d.targetStationIndex = (idx * 3) % store.stations.length;
            d.statusText = 'Em patrulha aérea LiDAR';
        });
        this.cb.onToast?.('🚁 Enxame Aéreo lançado! Águia-01 e Águia-02 mapeando telhados e focos via LiDAR.');
        this.cb.onChat?.('Central Drones', 'Enxame LiDAR (Águia-01 e Águia-02) decolou do Heliponto USF para mapeamento térmico.', 'bot');
        return true;
    }

    reset() {
        this.drones.forEach((d, idx) => {
            d.mesh.position.copy(d.homePos);
            d.mesh.rotation.set(0, 0, 0);
            d.lidarCone.visible = false;
            d.groundRing.visible = false;
            d.scanTimer = 0;
            d.targetStationIndex = idx * 3;
            d.state = idx === 0 ? 'patrol' : 'parked';
            d.statusText = idx === 0 ? 'Decolando para varredura LiDAR' : 'No Heliponto USF';
        });
    }

    update(dt, now) {
        const stations = store.stations;

        for (const d of this.drones) {
            d.lidarMat.uniforms.uTime.value = now;

            // Rotação das hélices
            const rotorSpeed = d.state === 'parked' ? 2.5 : 26;
            for (let i = 0; i < d.rotors.length; i++) {
                d.rotors[i].rotation.y += dt * rotorSpeed * (i % 2 === 0 ? 1 : -1);
            }

            if (d.state === 'parked') {
                d.lidarCone.visible = false;
                d.groundRing.visible = false;
                d.mesh.position.lerp(d.homePos, Math.min(1, dt * 4));
                d.mesh.rotation.x *= 0.9;
                d.mesh.rotation.z *= 0.9;
                continue;
            }

            if (d.state === 'returning') {
                _toTarget.subVectors(d.homePos, d.mesh.position);
                const dist = _toTarget.length();
                if (dist < 0.25) {
                    d.mesh.position.copy(d.homePos);
                    d.state = 'parked';
                    d.statusText = 'No Heliponto USF';
                } else {
                    _toTarget.divideScalar(dist);
                    d.mesh.position.addScaledVector(_toTarget, d.speed * dt);
                    const ang = Math.atan2(_toTarget.x, _toTarget.z);
                    d.mesh.rotation.y = dampAngle(d.mesh.rotation.y, ang, 5, dt);
                }
                continue;
            }

            const targetSt = stations[d.targetStationIndex % stations.length];
            const hoverX = targetSt.housePos.x;
            const hoverZ = targetSt.housePos.z + targetSt.facingZ * 1.1;
            const hoverY = d.cruiseAltitude + Math.sin(now * 2.5 + d.targetStationIndex) * 0.28;

            if (d.state === 'patrol') {
                d.lidarCone.visible = false;
                d.groundRing.visible = false;

                _toTarget.set(hoverX - d.mesh.position.x, hoverY - d.mesh.position.y, hoverZ - d.mesh.position.z);
                const dist = _toTarget.length();
                if (dist < 0.65) {
                    d.state = 'scanning';
                    d.scanTimer = 0;
                    d.statusText = `Varredura LiDAR → Casa ${targetSt.number}`;
                } else {
                    _toTarget.divideScalar(dist);
                    d.mesh.position.addScaledVector(_toTarget, d.speed * dt);
                    const ang = Math.atan2(_toTarget.x, _toTarget.z);
                    d.mesh.rotation.y = dampAngle(d.mesh.rotation.y, ang, 4.5, dt);
                    d.mesh.rotation.x = 0.14;
                }
            } else if (d.state === 'scanning') {
                d.scanTimer += dt;
                d.mesh.position.x += (hoverX - d.mesh.position.x) * Math.min(1, dt * 3);
                d.mesh.position.z += (hoverZ - d.mesh.position.z) * Math.min(1, dt * 3);
                d.mesh.position.y += (hoverY - d.mesh.position.y) * Math.min(1, dt * 3);
                d.mesh.rotation.x *= 0.9;
                d.mesh.rotation.y += dt * 0.75;

                // Ativa cone volumétrico LiDAR e anel holográfico sobre o alvo
                d.lidarCone.visible = true;
                const hasHazard = targetSt.hasDengue || targetSt.hasTrash;
                d.lidarMat.uniforms.uColor.value.setHex(hasHazard ? 0xf43f5e : d.accent);
                d.groundRing.visible = true;
                d.groundRing.position.set(d.mesh.position.x, 0.35, d.mesh.position.z);
                d.groundRing.material.color.setHex(hasHazard ? 0xf43f5e : d.accent);
                d.groundRing.scale.setScalar(0.85 + Math.sin(now * 6) * 0.18);

                if (d.scanTimer >= 3.2) {
                    if (hasHazard && !targetSt.lidarMarked) {
                        targetSt.lidarMarked = true;
                        store.stats.lidarScans++;
                        this.cb.onLidarDetect?.(d, targetSt);
                    }
                    d.lidarCone.visible = false;
                    d.groundRing.visible = false;
                    d.targetStationIndex = (d.targetStationIndex + 1) % stations.length;
                    d.state = 'patrol';
                    d.statusText = `Patrulhando rumo à Casa ${stations[d.targetStationIndex].number}`;
                }
            }
        }
    }
}
