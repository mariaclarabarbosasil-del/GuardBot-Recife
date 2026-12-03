import * as THREE from 'three';

/**
 * Catálogo centralizado de geometrias e materiais compartilhados.
 * Evita centenas de uploads redundantes para a GPU e previne vazamentos de VRAM.
 */
export const SharedAssets = {
    geometries: {
        // Infraestrutura
        drainFrame: new THREE.BoxGeometry(1.15, 0.05, 0.56),
        drainCavity: new THREE.PlaneGeometry(0.96, 0.38),
        drainBar: new THREE.BoxGeometry(0.04, 0.02, 0.38),
        drainCurbSlot: new THREE.BoxGeometry(1.0, 0.1, 0.08),
        lampPole: new THREE.CylinderGeometry(0.08, 0.11, 4.9, 8),
        lampArm: new THREE.BoxGeometry(0.08, 0.08, 1.15),
        lampHousing: new THREE.BoxGeometry(0.32, 0.1, 0.46),
        lampBulb: new THREE.BoxGeometry(0.26, 0.07, 0.36),
        lampCone: new THREE.ConeGeometry(2.3, 4.6, 16, 1, true),
        crosswalkStripe: new THREE.PlaneGeometry(1.9, 0.42),

        // Vegetação
        palmFrond: new THREE.ConeGeometry(0.42, 2.5, 5),
        coconut: new THREE.SphereGeometry(0.16, 8, 8),
        treeTrunk: new THREE.CylinderGeometry(0.16, 0.24, 2.2, 8),
        bushBase: new THREE.DodecahedronGeometry(0.55, 1),
        bushFlower: new THREE.SphereGeometry(0.09, 6, 6),

        // Casas
        houseWalls: new THREE.BoxGeometry(6.2, 3.2, 4.4),
        houseRoof: new THREE.ConeGeometry(4.85, 1.75, 4),
        tankStand: new THREE.BoxGeometry(1.15, 0.55, 1.15),
        waterTank: new THREE.CylinderGeometry(0.48, 0.40, 0.72, 16),
        tankLid: new THREE.CylinderGeometry(0.51, 0.51, 0.08, 16),
        porchFloor: new THREE.BoxGeometry(6.2, 0.14, 0.78),
        porchRoof: new THREE.BoxGeometry(6.35, 0.12, 1.05),
        porchPillar: new THREE.BoxGeometry(0.16, 2.38, 0.16),
        sideWall: new THREE.BoxGeometry(0.18, 0.95, 5.1),
        wallPost: new THREE.BoxGeometry(0.28, 1.15, 0.28),
        frontWallSeg: new THREE.BoxGeometry(0.95, 0.88, 0.16),
        gateRail: new THREE.BoxGeometry(0.62, 0.05, 0.05),
        gateBar: new THREE.CylinderGeometry(0.016, 0.016, 0.74, 6),
        houseDoor: new THREE.BoxGeometry(1.1, 2.15, 0.12),
        houseWindow: new THREE.BoxGeometry(1.25, 1.05, 0.12),
        housePlate: new THREE.PlaneGeometry(0.82, 0.4),

        // Vasos, Mosquitos e Entulhos
        potSaucer: new THREE.CylinderGeometry(0.42, 0.36, 0.08, 16),
        potBody: new THREE.CylinderGeometry(0.34, 0.25, 0.45, 14),
        potLeaf: new THREE.ConeGeometry(0.16, 0.58, 6),
        mosquitoBody: new THREE.SphereGeometry(0.036, 6, 6),
        mosquitoStripe: new THREE.SphereGeometry(0.025, 6, 6),
        mosquitoWing: new THREE.PlaneGeometry(0.11, 0.045),
        alertHalo: new THREE.RingGeometry(0.32, 0.40, 20),
        tire: new THREE.TorusGeometry(0.32, 0.115, 10, 20),
        tireWater: new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16),
        waterDrop: new THREE.SphereGeometry(0.034, 6, 6),
        mistDrop: new THREE.SphereGeometry(0.055, 6, 6),
        splashPuddle: new THREE.CircleGeometry(0.32, 16),
        bottleBody: new THREE.CylinderGeometry(0.065, 0.068, 0.26, 10),
        bottleNeck: new THREE.CylinderGeometry(0.028, 0.06, 0.08, 10),
        bottleCap: new THREE.CylinderGeometry(0.032, 0.032, 0.03, 8),
        tinCan: new THREE.CylinderGeometry(0.055, 0.055, 0.15, 10),
        trashBag: new THREE.DodecahedronGeometry(0.24, 1)
    },

    materials: {
        drainFrame: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 }),
        drainCavity: new THREE.MeshBasicMaterial({ color: 0x090d16 }),
        drainBar: new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.4 }),
        drainSlot: new THREE.MeshBasicMaterial({ color: 0x020617 }),
        lampPole: new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 }),
        lampHousing: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
        crosswalkStripe: new THREE.MeshBasicMaterial({ color: 0xf8fafc }),

        palmTrunk: new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.92 }),
        palmFrond: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, side: THREE.DoubleSide }),
        coconut: new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.6 }),
        treeTrunk: new THREE.MeshStandardMaterial({ color: 0x713f12, roughness: 0.9 }),
        bushGreen: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }),

        tankStand: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }),
        waterTank: new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }),
        tankLid: new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.4 }),
        porchFloor: new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.85 }),
        porchPillar: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
        muro: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }),
        coping: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 }),
        gate: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.35 }),
        houseDoor: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
        houseWindow: new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.2, metalness: 0.35 }),

        terracottaPot: new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }),
        mosquitoBody: new THREE.MeshBasicMaterial({ color: 0x0f172a }),
        mosquitoStripe: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        mosquitoWing: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
        alertHalo: new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),

        tireRubber: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 }),
        tireWater: new THREE.MeshStandardMaterial({ color: 0xef4444, transparent: true, opacity: 0.85, roughness: 0.2 }),
        drainDrop: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 }),
        splashPuddle: new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 }),
        bottleCap: new THREE.MeshStandardMaterial({ color: 0xef4444 }),
        tinCan: new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.75, roughness: 0.3 }),
        trashBag: new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 }),

        humanSkin: new THREE.MeshStandardMaterial({ color: 0xd9a077, roughness: 0.65 }),
        humanShoe: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
        humanHair: new THREE.MeshStandardMaterial({ color: 0x271911, roughness: 0.85 }),
        humanEye: new THREE.MeshBasicMaterial({ color: 0x0f172a })
    }
};
