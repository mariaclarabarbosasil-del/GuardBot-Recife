import * as THREE from 'three';
import { SCENE_CONFIG, RAIN_SETTINGS } from '../config/constants.js';
import { makeGradientTexture } from '../utils/textures.js';
import { freezeStaticSubtree } from '../utils/dispose.js';
import { store } from '../state/store.js';

const _sunnySunColor = new THREE.Color(0xfffbeb);
const _moonLightColor = new THREE.Color(0x93c5fd);
const _nightFogColor = new THREE.Color(SCENE_CONFIG.nightFogHex);
const _tmpFogColor = new THREE.Color();

export class SkyAndWeather {
    constructor(engine) {
        this.engine = engine;
        this.rainySkyMat = null;
        this.nightSkyMat = null;
        this.starsMat = null;
        this.rainGeo = null;
        this.rainSystem = null;
        this.currentRiverY = -0.01;

        this._buildSkyDomes();
        this._buildRainParticles();
    }

    _buildSkyDomes() {
        const skyGroup = new THREE.Group();

        const sunnyTex = makeGradientTexture([
            [0.0, '#1d4ed8'],
            [0.38, '#38bdf8'],
            [0.72, '#bae6fd'],
            [1.0, '#fef3c7']
        ]);
        const sunnySkyMesh = new THREE.Mesh(
            new THREE.SphereGeometry(152, 24, 16),
            new THREE.MeshBasicMaterial({ map: sunnyTex, side: THREE.BackSide, fog: false, depthWrite: false })
        );
        skyGroup.add(sunnySkyMesh);

        const rainyTex = makeGradientTexture([
            [0.0, '#0f172a'],
            [0.40, '#1e293b'],
            [0.72, '#334155'],
            [1.0, '#475569']
        ]);
        this.rainySkyMat = new THREE.MeshBasicMaterial({
            map: rainyTex,
            side: THREE.BackSide,
            fog: false,
            transparent: true,
            opacity: 0,
            depthWrite: false
        });
        const rainySkyMesh = new THREE.Mesh(new THREE.SphereGeometry(146, 24, 16), this.rainySkyMat);
        skyGroup.add(rainySkyMesh);

        const nightTex = makeGradientTexture([
            [0.0, '#020617'],
            [0.45, '#0b132b'],
            [0.78, '#172554'],
            [1.0, '#1e293b']
        ]);
        this.nightSkyMat = new THREE.MeshBasicMaterial({
            map: nightTex,
            side: THREE.BackSide,
            fog: false,
            transparent: true,
            opacity: 0,
            depthWrite: false
        });
        const nightSkyMesh = new THREE.Mesh(new THREE.SphereGeometry(140, 24, 16), this.nightSkyMat);
        skyGroup.add(nightSkyMesh);

        // Estrelas no céu noturno de Recife
        const starCount = 320;
        const starGeo = new THREE.BufferGeometry();
        const starPos = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.random() * Math.PI * 0.44;
            const r = 132;
            starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            starPos[i * 3 + 1] = r * Math.cos(phi) + 4;
            starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        }
        starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
        this.starsMat = new THREE.PointsMaterial({
            color: 0xe0f2fe,
            size: 0.75,
            transparent: true,
            opacity: 0,
            fog: false,
            depthWrite: false
        });
        const stars = new THREE.Points(starGeo, this.starsMat);
        skyGroup.add(stars);

        this.engine.scene.add(skyGroup);
        freezeStaticSubtree(skyGroup);
    }

    _buildRainParticles() {
        const { count, spreadX, spreadZ, maxHeight } = RAIN_SETTINGS;
        this.rainGeo = new THREE.BufferGeometry();
        const rainPos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            rainPos[i * 3] = (Math.random() - 0.5) * spreadX;
            rainPos[i * 3 + 1] = Math.random() * maxHeight;
            rainPos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
        }
        this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));

        this.rainSystem = new THREE.Points(
            this.rainGeo,
            new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.17, transparent: true, opacity: 0.8 })
        );
        this.rainSystem.frustumCulled = false;
        this.rainSystem.visible = false;
        this.engine.scene.add(this.rainSystem);
    }

    setRainActive(active) {
        store.rainActive = active;
        this.rainSystem.visible = active;
    }

    setNightMode(active) {
        store.isNight = active;
    }

    update(dt, now, { roadMaterials, streetLightRefs, riverMesh, buildingMats, drainVisuals }) {
        const targetRain = store.rainActive ? 1 : 0;
        const targetNight = store.isNight ? 1 : 0;

        const rainDirty = Math.abs(store.rainBlend - targetRain) > 0.002;
        const nightDirty = Math.abs(store.nightBlend - targetNight) > 0.002;

        if (rainDirty || nightDirty) {
            store.rainBlend += (targetRain - store.rainBlend) * Math.min(1, dt * 2.4);
            store.nightBlend += (targetNight - store.nightBlend) * Math.min(1, dt * 2.2);

            const rb = store.rainBlend;
            const nb = store.nightBlend;
            const lampFactor = Math.min(1, Math.max(rb, nb));

            if (this.rainySkyMat) this.rainySkyMat.opacity = rb * (1 - nb * 0.4);
            if (this.nightSkyMat) this.nightSkyMat.opacity = nb;
            if (this.starsMat) this.starsMat.opacity = nb * (1 - rb * 0.85);

            const { scene, sunnyFogColor, rainyFogColor, sunLight, hemiLight, renderer } = this.engine;
            _tmpFogColor.copy(sunnyFogColor).lerp(rainyFogColor, rb).lerp(_nightFogColor, nb);
            scene.fog.color.copy(_tmpFogColor);
            scene.fog.density =
                SCENE_CONFIG.baseFogDensity +
                rb * SCENE_CONFIG.rainExtraFogDensity +
                nb * SCENE_CONFIG.nightExtraFogDensity;

            const daySun = SCENE_CONFIG.sunnySunIntensity - rb * SCENE_CONFIG.rainSunDrop;
            sunLight.intensity = THREE.MathUtils.lerp(daySun, SCENE_CONFIG.nightMoonIntensity, nb);
            sunLight.color.copy(_sunnySunColor).lerp(_moonLightColor, nb);

            const dayHemi = SCENE_CONFIG.sunnyHemiIntensity - rb * SCENE_CONFIG.rainHemiDrop;
            hemiLight.intensity = THREE.MathUtils.lerp(dayHemi, SCENE_CONFIG.nightHemiIntensity, nb);

            const dayExp = SCENE_CONFIG.sunnyExposure - rb * SCENE_CONFIG.rainExposureDrop;
            renderer.toneMappingExposure = THREE.MathUtils.lerp(dayExp, SCENE_CONFIG.nightExposure, nb);

            for (const mat of roadMaterials) {
                mat.roughness = 0.83 - rb * 0.54;
                mat.metalness = rb * 0.25;
            }

            for (const sl of streetLightRefs) {
                sl.bulbMat.emissiveIntensity = 0.2 + lampFactor * 2.4;
                sl.coneMat.opacity = lampFactor * (0.16 + nb * 0.08);
                if (sl.pLight) sl.pLight.intensity = lampFactor * SCENE_CONFIG.streetPointLightCandela;
            }

            if (buildingMats) {
                for (const bm of buildingMats) {
                    bm.emissiveIntensity = nb * 0.55 + rb * 0.12;
                }
            }
        }

        // Maré dinâmica do Rio Capibaribe (sobe na maré alta / chuva forte)
        if (riverMesh) {
            const effectiveTide = Math.min(1, store.tideLevel + store.rainBlend * 0.35);
            const targetRiverY = -0.06 + effectiveTide * 0.42 + Math.sin(now * 1.4) * 0.025;
            this.currentRiverY += (targetRiverY - this.currentRiverY) * Math.min(1, dt * 2.0);
            riverMesh.position.y = this.currentRiverY;
        }

        // Alagamento progressivo nos bueiros entupidos
        if (drainVisuals) {
            for (const dr of store.drains) {
                const dv = drainVisuals[dr.id];
                if (!dv) continue;
                const targetFlood = dr.isClogged ? (store.rainActive ? 1.0 : 0.65) : 0;
                dr.floodLevel += (targetFlood - dr.floodLevel) * Math.min(1, dt * 1.1);

                dv.clogGroup.visible = dr.isClogged;
                const activeFlood = dr.floodLevel > 0.03;
                dv.floodPuddle.visible = activeFlood;
                dv.alertRing.visible = dr.isClogged;

                if (activeFlood) {
                    const s = 0.35 + dr.floodLevel * 1.15;
                    dv.floodPuddle.scale.set(s, s * 0.82, 1);
                    dv.floodPuddleMat.opacity = 0.25 + dr.floodLevel * 0.45;
                }
                if (dr.isClogged) {
                    const pulse = 0.88 + Math.sin(now * 5.2) * 0.16;
                    dv.alertRing.scale.setScalar(pulse);
                }
            }
        }

        // Partículas de Chuva APAC
        if (store.rainActive) {
            const { count, spreadX, windSpeedX, fallSpeedY } = RAIN_SETTINGS;
            const arr = this.rainGeo.attributes.position.array;
            for (let i = 0; i < count; i++) {
                arr[i * 3] -= windSpeedX * dt;
                arr[i * 3 + 1] -= fallSpeedY * dt;
                if (arr[i * 3 + 1] < 0) {
                    arr[i * 3 + 1] = 27;
                    arr[i * 3] = (Math.random() - 0.5) * spreadX;
                }
            }
            this.rainGeo.attributes.position.needsUpdate = true;
        }
    }
}
