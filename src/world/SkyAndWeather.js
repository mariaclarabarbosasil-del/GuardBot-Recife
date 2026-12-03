import * as THREE from 'three';
import { SCENE_CONFIG, RAIN_SETTINGS } from '../config/constants.js';
import { makeGradientTexture } from '../utils/textures.js';
import { freezeStaticSubtree } from '../utils/dispose.js';
import { store } from '../state/store.js';

export class SkyAndWeather {
    constructor(engine) {
        this.engine = engine;
        this.rainySkyMat = null;
        this.rainGeo = null;
        this.rainSystem = null;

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
            new THREE.SphereGeometry(148, 24, 16),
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
        const rainySkyMesh = new THREE.Mesh(new THREE.SphereGeometry(142, 24, 16), this.rainySkyMat);
        skyGroup.add(rainySkyMesh);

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

    update(dt, roadMaterials, streetLightRefs) {
        const targetRain = store.rainActive ? 1 : 0;
        if (Math.abs(store.rainBlend - targetRain) > 0.002) {
            store.rainBlend += (targetRain - store.rainBlend) * Math.min(1, dt * 2.4);
            const rb = store.rainBlend;

            if (this.rainySkyMat) this.rainySkyMat.opacity = rb;

            const { scene, sunnyFogColor, rainyFogColor, sunLight, hemiLight, renderer } = this.engine;
            scene.fog.color.copy(sunnyFogColor).lerp(rainyFogColor, rb);
            scene.fog.density = SCENE_CONFIG.baseFogDensity + rb * SCENE_CONFIG.rainExtraFogDensity;
            sunLight.intensity = SCENE_CONFIG.sunnySunIntensity - rb * SCENE_CONFIG.rainSunDrop;
            hemiLight.intensity = SCENE_CONFIG.sunnyHemiIntensity - rb * SCENE_CONFIG.rainHemiDrop;
            renderer.toneMappingExposure = SCENE_CONFIG.sunnyExposure - rb * SCENE_CONFIG.rainExposureDrop;

            for (const mat of roadMaterials) {
                mat.roughness = 0.83 - rb * 0.54;
                mat.metalness = rb * 0.25;
            }

            for (const sl of streetLightRefs) {
                sl.bulbMat.emissiveIntensity = 0.2 + rb * 2.2;
                sl.coneMat.opacity = rb * 0.16;
                if (sl.pLight) sl.pLight.intensity = rb * SCENE_CONFIG.streetPointLightCandela;
            }
        }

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
