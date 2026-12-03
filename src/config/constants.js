import * as THREE from 'three';

export const SCENE_CONFIG = {
    fov: 48,
    near: 0.1,
    far: 240,
    maxPixelRatio: 2,
    sunnyFogHex: 0xbfdbfe,
    rainyFogHex: 0x334155,
    baseFogDensity: 0.0082,
    rainExtraFogDensity: 0.0072,
    sunnyExposure: 1.05,
    rainExposureDrop: 0.20,
    // Calibrated for Three.js r186 PBR lighting
    sunnySunIntensity: 3.1,
    rainSunDrop: 2.1,
    sunnyHemiIntensity: 1.65,
    rainHemiDrop: 0.65,
    streetPointLightCandela: 55
};

export const CAMERA_PRESETS = {
    city: {
        target: new THREE.Vector3(0, 0.8, 4),
        theta: 0.40,
        phi: 0.96,
        radius: 38
    },
    post: {
        target: new THREE.Vector3(-24.8, 1.5, 1.5),
        theta: 0.25,
        phi: 1.04,
        radius: 18.5
    }
};

export const CAMERA_LIMITS = {
    minPhi: 0.25,
    maxPhi: 1.42,
    minRadius: 5.5,
    maxRadius: 68
};

export const USF_BAYS = [
    { x: -24.2, z: 3.1 },
    { x: -21.8, z: 3.1 },
    { x: -19.4, z: 3.1 },
    { x: -17.0, z: 3.1 }
];

export const ECOPONTO_CENTER = new THREE.Vector3(-31.2, 0.13, 0.2);
export const ECOPONTO_DROP_POS = new THREE.Vector3(-31.2, 0.15, 3.25);

export const ROBOT_SETTINGS = {
    moveSpeed: 5.8,
    waypointThreshold: 0.2,
    repelRadius: 1.35,
    yieldRadius: 1.1,
    staggerDelaySec: 1.2,
    minStageDurationSec: {
        coleta: 7.2,
        default: 2.6,
        unload: 2.8
    }
};

export const RAIN_SETTINGS = {
    count: 950,
    spreadX: 96,
    spreadZ: 84,
    maxHeight: 28,
    windSpeedX: 2.4,
    fallSpeedY: 24
};
