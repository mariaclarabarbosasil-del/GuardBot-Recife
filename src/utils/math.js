import * as THREE from 'three';

const _projVec = new THREE.Vector3();

/**
 * Normaliza a diferença entre dois ângulos para o intervalo [-PI, PI].
 */
export function shortestAngleDiff(target, current) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
}

/**
 * Interpola suavemente um ângulo em direção ao alvo.
 */
export function dampAngle(current, target, speed, dt) {
    return current + shortestAngleDiff(target, current) * Math.min(1, dt * speed);
}

/**
 * Projeta uma coordenada 3D de mundo para coordenadas 2D de tela sem alocar vetores na Heap.
 */
export function projectToScreen(worldPos, yOffset, camera, out) {
    _projVec.set(worldPos.x, worldPos.y + yOffset, worldPos.z).project(camera);
    out.x = (_projVec.x * 0.5 + 0.5) * window.innerWidth;
    out.y = (-_projVec.y * 0.5 + 0.5) * window.innerHeight;
    out.visible =
        _projVec.z < 1 &&
        _projVec.x >= -1.05 &&
        _projVec.x <= 1.05 &&
        _projVec.y >= -1.05 &&
        _projVec.y <= 1.05;
    return out;
}
