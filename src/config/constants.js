import * as THREE from 'three';

export const SCENE_CONFIG = {
    fov: 48,
    near: 0.1,
    far: 240,
    maxPixelRatio: 2,
    sunnyFogHex: 0xbfdbfe,
    rainyFogHex: 0x334155,
    nightFogHex: 0x090f1f,
    baseFogDensity: 0.0082,
    rainExtraFogDensity: 0.0072,
    nightExtraFogDensity: 0.0045,
    sunnyExposure: 1.05,
    rainExposureDrop: 0.20,
    nightExposure: 0.78,
    // Calibrated for Three.js r186 PBR lighting
    sunnySunIntensity: 3.1,
    rainSunDrop: 2.1,
    nightMoonIntensity: 0.42,
    sunnyHemiIntensity: 1.65,
    rainHemiDrop: 0.65,
    nightHemiIntensity: 0.36,
    streetPointLightCandela: 65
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
    },
    river: {
        target: new THREE.Vector3(0, 1.4, -38.5),
        theta: 0.35,
        phi: 1.08,
        radius: 26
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

export const HELIPAD_POS = new THREE.Vector3(-20.6, 4.06, -0.6);

export const DRONE_CONFIGS = Object.freeze([
    Object.freeze({
        id: 'aguia1',
        name: 'Águia-01',
        accent: 0x22d3ee,
        homePos: Object.freeze({ x: -21.8, y: 4.35, z: -0.6 }),
        cruiseAltitude: 9.2
    }),
    Object.freeze({
        id: 'aguia2',
        name: 'Águia-02',
        accent: 0x34d399,
        homePos: Object.freeze({ x: -19.4, y: 4.35, z: -0.6 }),
        cruiseAltitude: 10.6
    })
]);

export const ECOPONTO_CENTER = new THREE.Vector3(-31.2, 0.13, 0.2);
export const ECOPONTO_DROP_POS = new THREE.Vector3(-31.2, 0.15, 3.25);

export const INTERACTIVE_DRAINS = Object.freeze([
    Object.freeze({ id: 'bueiro-1', label: 'Bueiro Av. Principal (Oeste)', x: -16, z: 5.02, facingDir: 1 }),
    Object.freeze({ id: 'bueiro-2', label: 'Bueiro Av. Principal (Centro)', x: -2, z: 5.02, facingDir: 1 }),
    Object.freeze({ id: 'bueiro-3', label: 'Bueiro Av. Principal (Leste)', x: 10, z: 5.02, facingDir: 1 }),
    Object.freeze({ id: 'bueiro-4', label: 'Bueiro Av. Principal (Sul)', x: 1, z: 12.98, facingDir: -1 })
]);

export const ROBOT_SETTINGS = {
    moveSpeed: 5.8,
    waypointThreshold: 0.2,
    repelRadius: 1.35,
    yieldRadius: 1.1,
    staggerDelaySec: 1.2,
    minStageDurationSec: {
        coleta: 7.2,
        desobstruir: 4.2,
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

export const RECIFE_COORDS = {
    latitude: -8.0476,
    longitude: -34.8770,
    timezone: 'America/Recife'
};
