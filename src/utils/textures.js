import * as THREE from 'three';

/**
 * Garante o espaço de cor sRGB correto para texturas geradas via Canvas 2D (Three.js r186+).
 */
function createSRGBCanvasTexture(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

export function makeGradientTexture(stops) {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [pos, col] of stops) {
        grad.addColorStop(pos, col);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
    return createSRGBCanvasTexture(c);
}

export function makeAsphaltTexture(repeatX = 12, repeatY = 2, maxAnisotropy = 4) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
        const g = 42 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${g},${g + 5},${g + 12})`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(24, 124, 90, 8);
    ctx.fillRect(156, 124, 80, 8);

    const tex = createSRGBCanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    return tex;
}

export function makeSidewalkTexture(repeatX = 24, repeatY = 4, maxAnisotropy = 4) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
        for (let x = 0; x < 128; x += 32) {
            ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? '#e2e8f0' : '#cbd5e1';
            ctx.fillRect(x + 1, y + 1, 30, 30);
            ctx.strokeRect(x, y, 32, 32);
        }
    }

    const tex = createSRGBCanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    return tex;
}

export function makeBuildingTexture(baseColor) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 256);
    for (let row = 16; row < 240; row += 26) {
        for (let col = 14; col < 112; col += 26) {
            ctx.fillStyle = Math.random() > 0.25 ? '#38bdf8' : '#0ea5e9';
            ctx.fillRect(col, row, 18, 16);
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(col + 2, row + 2, 6, 12);
        }
    }
    return createSRGBCanvasTexture(c);
}

export function makeSignTexture({ bgColor, borderColor, title, titleColor = '#ffffff', subtitle, subtitleColor }) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = titleColor;
    ctx.font = 'bold 40px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 60);
    ctx.fillStyle = subtitleColor;
    ctx.font = 'bold 25px Inter, sans-serif';
    ctx.fillText(subtitle, 256, 102);
    return createSRGBCanvasTexture(c);
}

export function makeHouseNumberTexture(houseNumber) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 38px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(houseNumber, 64, 46);
    const tex = createSRGBCanvasTexture(c);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    return tex;
}
