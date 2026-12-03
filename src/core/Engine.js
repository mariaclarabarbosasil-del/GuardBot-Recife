import * as THREE from 'three';
import { SCENE_CONFIG } from '../config/constants.js';

export class Engine {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();

        this.sunnyFogColor = new THREE.Color(SCENE_CONFIG.sunnyFogHex);
        this.rainyFogColor = new THREE.Color(SCENE_CONFIG.rainyFogHex);
        this.scene.fog = new THREE.FogExp2(this.sunnyFogColor.getHex(), SCENE_CONFIG.baseFogDensity);

        this.camera = new THREE.PerspectiveCamera(
            SCENE_CONFIG.fov,
            window.innerWidth / window.innerHeight,
            SCENE_CONFIG.near,
            SCENE_CONFIG.far
        );

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, SCENE_CONFIG.maxPixelRatio));
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap; // Padrão recomendado no Three.js r186
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = SCENE_CONFIG.sunnyExposure;
        this.container.appendChild(this.renderer.domElement);

        this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

        // Iluminação física calibrada para r186
        this.hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, SCENE_CONFIG.sunnyHemiIntensity);
        this.scene.add(this.hemiLight);

        this.sunLight = new THREE.DirectionalLight(0xfffbeb, SCENE_CONFIG.sunnySunIntensity);
        this.sunLight.position.set(28, 42, 26);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.set(2048, 2048);
        this.sunLight.shadow.camera.near = 6;
        this.sunLight.shadow.camera.far = 115;
        const d = 44;
        this.sunLight.shadow.camera.left = -d;
        this.sunLight.shadow.camera.right = d;
        this.sunLight.shadow.camera.top = d;
        this.sunLight.shadow.camera.bottom = -d;
        this.sunLight.shadow.bias = -0.0002;
        this.sunLight.shadow.normalBias = 0.02;
        this.sunLight.shadow.camera.updateProjectionMatrix();
        this.scene.add(this.sunLight);

        // Timer moderno (substitui THREE.Clock depreciado no r183+)
        this.timer = new THREE.Timer();
        this.timer.connect(document);

        this._handleResize = this._handleResize.bind(this);
        window.addEventListener('resize', this._handleResize);
    }

    _handleResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    startLoop(onFrame) {
        this.renderer.setAnimationLoop(() => {
            this.timer.update();
            const dt = Math.min(this.timer.getDelta(), 0.05);
            const elapsed = this.timer.getElapsed();
            onFrame(dt, elapsed);
            this.renderer.render(this.scene, this.camera);
        });
    }
}
