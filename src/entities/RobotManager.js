import * as THREE from 'three';
import { ROBOT_CONFIGS } from '../config/stationsData.js';
import { ECOPONTO_CENTER, ECOPONTO_DROP_POS, ROBOT_SETTINGS } from '../config/constants.js';
import { SharedAssets } from '../world/SharedAssets.js';
import { resetDebrisPileVisuals } from '../world/HousesBuilder.js';
import { dampAngle } from '../utils/math.js';
import { store } from '../state/store.js';

// Vetores temporários reutilizados (zero alocação na Heap por frame)
const _toWp = new THREE.Vector3();
const _repel = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _nozzlePos = new THREE.Vector3();
const _spoutPos = new THREE.Vector3();
const _plantTop = new THREE.Vector3();

// Geometrias e materiais compartilhados entre os 4 robôs
const ROBOT_SHARED = {
    baseGeo: new THREE.CylinderGeometry(0.42, 0.46, 0.24, 18),
    baseMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 }),
    bodyGeo: new THREE.BoxGeometry(0.62, 0.72, 0.46),
    bodyMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.2 }),
    vestGeo: new THREE.BoxGeometry(0.65, 0.56, 0.49),
    vestMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }),
    binGeo: new THREE.BoxGeometry(0.48, 0.24, 0.28),
    binMat: new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.4 }),
    miniTireGeo: new THREE.TorusGeometry(0.14, 0.055, 8, 16),
    miniBottle1Geo: new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8),
    miniBottle1Mat: new THREE.MeshStandardMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 }),
    miniBottle2Geo: new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8),
    miniBottle2Mat: new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
    headGeo: new THREE.BoxGeometry(0.54, 0.38, 0.42),
    headMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 }),
    visorGeo: new THREE.PlaneGeometry(0.46, 0.23),
    antGeo: new THREE.CylinderGeometry(0.015, 0.015, 0.25, 6),
    antMat: new THREE.MeshStandardMaterial({ color: 0x64748b }),
    beaconGeo: new THREE.SphereGeometry(0.06, 10, 10),
    armShaftGeo: new THREE.CylinderGeometry(0.055, 0.055, 0.56, 8),
    armShaftMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5 }),
    canGeo: new THREE.CylinderGeometry(0.11, 0.13, 0.22, 12),
    canMat: new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.35 }),
    spoutGeo: new THREE.CylinderGeometry(0.025, 0.04, 0.26, 8),
    spoutMat: new THREE.MeshStandardMaterial({ color: 0x38bdf8 }),
    sprayerGeo: new THREE.CylinderGeometry(0.08, 0.09, 0.28, 12),
    sprayerMat: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35 }),
    clawFingerGeo: new THREE.BoxGeometry(0.035, 0.04, 0.18),
    clawFingerMat: new THREE.MeshStandardMaterial({ color: 0xf59e0b }),
    waterDropMat: new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    mistDropMat: new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.78 }),
    beamGeo: new THREE.ConeGeometry(0.32, 1.15, 12, 1, true),
    beamMat: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
};

function drawVisorExpression(ctx, mode, accentHex) {
    const w = 256;
    const h = 128;
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    if (mode === 'alert_red') {
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(40, 38); ctx.lineTo(96, 52); ctx.lineTo(92, 82); ctx.lineTo(40, 76); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(216, 38); ctx.lineTo(160, 52); ctx.lineTo(164, 82); ctx.lineTo(216, 76); ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fecaca';
        ctx.font = 'bold 42px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', 128, 80);
    } else if (mode === 'scan_yellow') {
        ctx.strokeStyle = '#facc15';
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 6;
        ctx.fillRect(28, 56, 200, 14);
        ctx.beginPath(); ctx.arc(82, 63, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(174, 63, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SCAN ♻️', 128, 114);
    } else if (mode === 'water_blue') {
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#0ea5e9';
        ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(82, 58, 22, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(174, 58, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath(); ctx.arc(76, 51, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(168, 51, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(128, 86, 22, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    } else if (mode === 'happy_green') {
        ctx.strokeStyle = '#34d399';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(80, 74, 24, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.beginPath(); ctx.arc(176, 74, 24, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(128, 80, 28, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
    } else {
        const hexStr = '#' + accentHex.toString(16).padStart(6, '0');
        ctx.fillStyle = hexStr;
        ctx.shadowColor = hexStr;
        ctx.shadowBlur = 12;
        ctx.fillRect(56, 38, 42, 42);
        ctx.fillRect(158, 38, 42, 42);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(64, 46, 12, 12);
        ctx.fillRect(166, 46, 12, 12);
    }
    ctx.shadowBlur = 0;
}

function createRobotInstance(cfg, scene) {
    const root = new THREE.Group();
    root.position.set(cfg.bay.x, 0.15, cfg.bay.z);

    const base = new THREE.Mesh(ROBOT_SHARED.baseGeo, ROBOT_SHARED.baseMat);
    base.position.y = 0.16;
    base.castShadow = true;
    root.add(base);

    const upperPivot = new THREE.Group();
    upperPivot.position.y = 0.32;
    root.add(upperPivot);

    const body = new THREE.Mesh(ROBOT_SHARED.bodyGeo, ROBOT_SHARED.bodyMat);
    body.position.y = 0.44;
    body.castShadow = true;
    upperPivot.add(body);

    const vest = new THREE.Mesh(ROBOT_SHARED.vestGeo, ROBOT_SHARED.vestMat);
    vest.position.y = 0.42;
    upperPivot.add(vest);

    const bin = new THREE.Mesh(ROBOT_SHARED.binGeo, ROBOT_SHARED.binMat);
    bin.position.set(0, 0.24, 0.32);
    upperPivot.add(bin);

    const cargoGroup = new THREE.Group();
    cargoGroup.position.set(0, 0.38, 0.34);
    const miniTire = new THREE.Mesh(ROBOT_SHARED.miniTireGeo, SharedAssets.materials.tireRubber);
    miniTire.rotation.x = Math.PI / 2.4;
    miniTire.position.set(-0.06, 0.04, 0);
    cargoGroup.add(miniTire);

    const miniBottle1 = new THREE.Mesh(ROBOT_SHARED.miniBottle1Geo, ROBOT_SHARED.miniBottle1Mat);
    miniBottle1.position.set(0.11, 0.05, 0.02);
    miniBottle1.rotation.z = -0.25;
    cargoGroup.add(miniBottle1);

    const miniBottle2 = new THREE.Mesh(ROBOT_SHARED.miniBottle2Geo, ROBOT_SHARED.miniBottle2Mat);
    miniBottle2.position.set(0.15, 0.04, -0.05);
    miniBottle2.rotation.z = 0.22;
    cargoGroup.add(miniBottle2);
    cargoGroup.visible = false;
    upperPivot.add(cargoGroup);

    // Subgrupo da cabeça (ocultável no modo Câmera POV 1ª Pessoa!)
    const headGroup = new THREE.Group();
    const head = new THREE.Mesh(ROBOT_SHARED.headGeo, ROBOT_SHARED.headMat);
    head.position.y = 1.03;
    head.castShadow = true;
    headGroup.add(head);

    const visorCanvas = document.createElement('canvas');
    visorCanvas.width = 256;
    visorCanvas.height = 128;
    const visorCtx = visorCanvas.getContext('2d');
    drawVisorExpression(visorCtx, 'idle', cfg.accent);
    const visorTex = new THREE.CanvasTexture(visorCanvas);
    visorTex.colorSpace = THREE.SRGBColorSpace;

    const visor = new THREE.Mesh(ROBOT_SHARED.visorGeo, new THREE.MeshBasicMaterial({ map: visorTex }));
    visor.position.set(0, 1.03, 0.218);
    headGroup.add(visor);

    const ant = new THREE.Mesh(ROBOT_SHARED.antGeo, ROBOT_SHARED.antMat);
    ant.position.set(0, 1.33, 0);
    headGroup.add(ant);

    const beaconMat = new THREE.MeshStandardMaterial({
        color: cfg.accent,
        emissive: cfg.accent,
        emissiveIntensity: 1.0
    });
    const beacon = new THREE.Mesh(ROBOT_SHARED.beaconGeo, beaconMat);
    beacon.position.set(0, 1.47, 0);
    headGroup.add(beacon);
    upperPivot.add(headGroup);

    // Braço direito (regador + garra)
    const rightArm = new THREE.Group();
    rightArm.position.set(-0.42, 0.68, 0.05);
    const rShaft = new THREE.Mesh(ROBOT_SHARED.armShaftGeo, ROBOT_SHARED.armShaftMat);
    rShaft.position.y = -0.24;
    rightArm.add(rShaft);

    const canMesh = new THREE.Mesh(ROBOT_SHARED.canGeo, ROBOT_SHARED.canMat);
    canMesh.position.set(0, -0.52, 0.1);
    rightArm.add(canMesh);

    const spout = new THREE.Mesh(ROBOT_SHARED.spoutGeo, ROBOT_SHARED.spoutMat);
    spout.position.set(0, -0.50, 0.28);
    spout.rotation.x = Math.PI / 2.4;
    rightArm.add(spout);

    const rightClaw = new THREE.Group();
    rightClaw.position.set(0, -0.54, 0.16);
    const rcL = new THREE.Mesh(ROBOT_SHARED.clawFingerGeo, ROBOT_SHARED.clawFingerMat);
    const rcR = new THREE.Mesh(ROBOT_SHARED.clawFingerGeo, ROBOT_SHARED.clawFingerMat);
    rcL.position.x = -0.06;
    rcR.position.x = 0.06;
    rightClaw.add(rcL, rcR);
    rightClaw.visible = false;
    rightArm.add(rightClaw);
    upperPivot.add(rightArm);

    // Braço esquerdo (pulverizador Bti + garra)
    const leftArm = new THREE.Group();
    leftArm.position.set(0.42, 0.68, 0.05);
    const lShaft = new THREE.Mesh(ROBOT_SHARED.armShaftGeo, ROBOT_SHARED.armShaftMat);
    lShaft.position.y = -0.24;
    leftArm.add(lShaft);

    const sprayer = new THREE.Mesh(ROBOT_SHARED.sprayerGeo, ROBOT_SHARED.sprayerMat);
    sprayer.position.set(0, -0.52, 0.12);
    sprayer.rotation.x = Math.PI / 2.2;
    leftArm.add(sprayer);

    const leftClaw = new THREE.Group();
    leftClaw.position.set(0, -0.54, 0.16);
    const lcL = new THREE.Mesh(ROBOT_SHARED.clawFingerGeo, ROBOT_SHARED.clawFingerMat);
    const lcR = new THREE.Mesh(ROBOT_SHARED.clawFingerGeo, ROBOT_SHARED.clawFingerMat);
    lcL.position.x = -0.06;
    lcR.position.x = 0.06;
    leftClaw.add(lcL, lcR);
    leftClaw.visible = false;
    leftArm.add(leftClaw);
    upperPivot.add(leftArm);

    // Efeitos de água, névoa e feixe de coleta
    const waterDrops = [];
    const waterGroup = new THREE.Group();
    for (let i = 0; i < 14; i++) {
        const d = new THREE.Mesh(SharedAssets.geometries.waterDrop, ROBOT_SHARED.waterDropMat);
        waterGroup.add(d);
        waterDrops.push({ mesh: d, phase: i / 14 });
    }
    waterGroup.visible = false;
    scene.add(waterGroup);

    const mistDrops = [];
    const mistGroup = new THREE.Group();
    for (let i = 0; i < 16; i++) {
        const m = new THREE.Mesh(SharedAssets.geometries.mistDrop, ROBOT_SHARED.mistDropMat);
        mistGroup.add(m);
        mistDrops.push({ mesh: m, phase: i / 16, angle: (i / 16) * Math.PI * 2 });
    }
    mistGroup.visible = false;
    scene.add(mistGroup);

    const collectBeam = new THREE.Mesh(ROBOT_SHARED.beamGeo, ROBOT_SHARED.beamMat);
    collectBeam.visible = false;
    scene.add(collectBeam);

    scene.add(root);

    return {
        id: cfg.id,
        name: cfg.name,
        accent: cfg.accent,
        laneOffset: cfg.laneOffset,
        homeBay: new THREE.Vector3(cfg.bay.x, 0.15, cfg.bay.z),
        mesh: root,
        upperPivot,
        headGroup,
        cargoGroup,
        visorCtx,
        visorTex,
        visorMode: 'idle',
        beaconMat,
        rightArm,
        leftArm,
        rightClaw,
        leftClaw,
        rcL,
        rcR,
        lcL,
        lcR,
        waterGroup,
        waterDrops,
        mistGroup,
        mistDrops,
        collectBeam,
        state: 'parked', // 'parked' | 'moving' | 'working' | 'to_drain' | 'clearing_drain' | 'to_ecoponto' | 'unloading' | 'returning'
        statusText: 'Estacionado no Posto USF',
        waypoints: [],
        targetStation: null,
        targetDrain: null,
        stageQueue: [],
        stageIndex: -1,
        stageStarted: false,
        stageTime: 0,
        waitingSpeech: false,
        hasCargo: false,
        departureDelay: 0,
        unloadTime: 0,
        moveSpeed: ROBOT_SETTINGS.moveSpeed,
        bubbleText: '',
        bubbleStyle: 'bot'
    };
}

export class RobotManager {
    constructor(scene, stationVisuals, drainVisuals, facilities, speechService, interactionManager, callbacks = {}) {
        this.scene = scene;
        this.stationVisuals = stationVisuals;
        this.drainVisuals = drainVisuals;
        this.facilities = facilities;
        this.speech = speechService;
        this.cb = callbacks;

        this.robots = ROBOT_CONFIGS.map((cfg, idx) => {
            const bot = createRobotInstance(cfg, scene);
            if (interactionManager) {
                interactionManager.registerPickable(bot.mesh, { type: 'robot', robotIndex: idx });
            }
            return bot;
        });
    }

    setRobotVisor(bot, mode) {
        if (bot.visorMode === mode) return;
        bot.visorMode = mode;
        drawVisorExpression(bot.visorCtx, mode, bot.accent);
        bot.visorTex.needsUpdate = true;

        const colorMap = {
            idle: bot.accent,
            alert_red: 0xef4444,
            scan_yellow: 0xfacc15,
            water_blue: 0x38bdf8,
            happy_green: 0x34d399
        };
        const col = colorMap[mode] || bot.accent;
        bot.beaconMat.color.setHex(col);
        bot.beaconMat.emissive.setHex(col);
    }

    stopBotTools(bot) {
        bot.waterGroup.visible = false;
        bot.mistGroup.visible = false;
        bot.collectBeam.visible = false;
        bot.rightClaw.visible = false;
        bot.leftClaw.visible = false;
        bot.upperPivot.rotation.x = 0;
        bot.rightArm.rotation.set(0, 0, 0);
        bot.leftArm.rotation.set(0, 0, 0);
        if (bot.targetStation && this.stationVisuals[bot.targetStation.id]) {
            this.stationVisuals[bot.targetStation.id].debrisPile.userData.tireDrainGroup.visible = false;
        }
    }

    getAvailableRobot() {
        return (
            this.robots.find(r => r.state === 'parked') ||
            this.robots.find(r => r.state === 'returning') ||
            this.robots[store.activeRobotIndex] ||
            this.robots[0]
        );
    }

    _getStageStandPosition(st, vis, stageKey) {
        const zOffset = 1.05 * st.facingZ;
        if (stageKey === 'veneno' || stageKey === 'rega') {
            return new THREE.Vector3(vis.potWorldPos.x, 0.15, vis.potWorldPos.z + zOffset);
        }
        if (stageKey === 'coleta') {
            return new THREE.Vector3(vis.trashWorldPos.x, 0.15, vis.trashWorldPos.z + zOffset);
        }
        return new THREE.Vector3(vis.residentWorldPos.x, 0.15, vis.residentWorldPos.z + 1.25 * st.facingZ);
    }

    _buildRouteToStation(bot, startPos, st, firstStage) {
        const pts = [];
        const vis = this.stationVisuals[st.id];
        const targetPt = this._getStageStandPosition(st, vis, firstStage);
        const lo = bot.laneOffset;

        if (startPos.z < 4.0 && startPos.x < -14) {
            pts.push(new THREE.Vector3(startPos.x, 0.15, 5.15 + lo * 0.5));
        }

        if (st.street === 'Rua Residencial') {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.15 + lo * 0.5));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, -5.8 + lo * 0.5));
            pts.push(new THREE.Vector3(targetPt.x, 0.15, -5.8 + lo * 0.5));
        } else if (st.facingZ === -1) {
            const baseCrossX = Math.abs(startPos.x - (-12.5)) < Math.abs(startPos.x - (-1.0)) ? -12.5 : -1.0;
            const crossX = baseCrossX + lo * 0.8;
            pts.push(new THREE.Vector3(crossX, 0.15, 5.15 + lo * 0.5));
            pts.push(new THREE.Vector3(crossX, 0.15, 13.4 + lo * 0.5));
            pts.push(new THREE.Vector3(targetPt.x, 0.15, 13.4 + lo * 0.5));
        } else {
            pts.push(new THREE.Vector3(startPos.x, 0.15, 4.95 + lo * 0.5));
            pts.push(new THREE.Vector3(targetPt.x, 0.15, 4.95 + lo * 0.5));
        }

        pts.push(targetPt);
        return pts;
    }

    _buildRouteToDrain(bot, dr) {
        const pts = [];
        const startPos = bot.mesh.position;
        const lo = bot.laneOffset;
        if (startPos.z < 4.0 && startPos.x < -14) {
            pts.push(new THREE.Vector3(startPos.x, 0.15, 5.2 + lo * 0.4));
        }
        if (dr.facingDir === -1) {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.2 + lo * 0.4));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 12.2 + lo * 0.4));
            pts.push(new THREE.Vector3(dr.x, 0.15, 12.15));
        } else {
            pts.push(new THREE.Vector3(startPos.x, 0.15, 5.6 + lo * 0.35));
            pts.push(new THREE.Vector3(dr.x, 0.15, 5.95));
        }
        return pts;
    }

    _buildRouteToEcoponto(bot) {
        const pts = [];
        const p = bot.mesh.position;
        const lo = bot.laneOffset;
        if (p.z < -2) {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, -5.8 + lo * 0.5));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.2 + lo * 0.5));
        } else if (p.z > 10) {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 13.4 + lo * 0.5));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.2 + lo * 0.5));
        } else {
            pts.push(new THREE.Vector3(p.x, 0.15, 5.2 + lo * 0.5));
        }
        pts.push(new THREE.Vector3(ECOPONTO_DROP_POS.x + lo * 0.6, 0.15, 5.2 + lo * 0.5));
        pts.push(new THREE.Vector3(ECOPONTO_DROP_POS.x + lo * 0.6, 0.15, ECOPONTO_DROP_POS.z));
        return pts;
    }

    _buildReturnRoute(bot) {
        const pts = [];
        const p = bot.mesh.position;
        const lo = bot.laneOffset;
        if (p.z < -2) {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, -5.8 + lo * 0.5));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.2 + lo * 0.5));
        } else if (p.z > 10) {
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 13.4 + lo * 0.5));
            pts.push(new THREE.Vector3(-12.5 + lo, 0.15, 5.2 + lo * 0.5));
        } else {
            pts.push(new THREE.Vector3(p.x, 0.15, 5.05 + lo * 0.4));
        }
        pts.push(new THREE.Vector3(bot.homeBay.x, 0.15, 5.05 + lo * 0.4));
        pts.push(bot.homeBay.clone());
        return pts;
    }

    sendRobotToStation(bot, st, customStages = null, delaySeconds = 0, focusActive = true) {
        this.stopBotTools(bot);
        const stages = customStages ? [...customStages] : [];
        if (!customStages) {
            if (st.hasDengue) stages.push('veneno');
            if (st.needsWater) stages.push('rega');
            if (st.hasTrash) stages.push('coleta');
            stages.push('educar');
        }

        bot.targetDrain = null;
        bot.targetStation = st;
        bot.stageQueue = stages;
        bot.stageIndex = 0;
        bot.stageStarted = false;
        bot.stageTime = 0;
        bot.waitingSpeech = false;
        bot.departureDelay = delaySeconds;
        bot.state = 'moving';
        bot.waypoints = this._buildRouteToStation(bot, bot.mesh.position, st, stages[0]);
        this.setRobotVisor(bot, 'idle');

        if (delaySeconds > 0) {
            bot.statusText = `Aguardando saída escalonada → Casa ${st.number}`;
            bot.bubbleText = `⏳ Saída escalonada (${delaySeconds.toFixed(1)}s)...`;
        } else {
            bot.statusText = `Indo para Casa ${st.number} (${st.residentName})`;
            bot.bubbleText = `🚀 A caminho da Casa ${st.number}!`;
        }
        bot.bubbleStyle = 'bot';

        if (focusActive) {
            store.activeRobotIndex = this.robots.indexOf(bot);
        }
        this.cb.onTaskBar?.(`${bot.name} acionado → Casa ${st.number} (${st.residentName})`);
        this.cb.onChat?.(bot.name, `Rota traçada rumo à Casa ${st.number} (${st.street}).`, 'bot');
        this.cb.onUIUpdate?.();
    }

    dispatchToDrain(drainId, botOverride = null, focusActive = true) {
        let dr = drainId ? store.getDrainById(drainId) : store.drains.find(d => d.isClogged);
        if (!dr) {
            // Se nenhum bueiro estiver entupido, entope o primeiro para demonstração imediata
            dr = store.drains[0];
            dr.isClogged = true;
            store.stats.drainsTotal++;
        } else if (!dr.isClogged) {
            dr.isClogged = true;
            store.stats.drainsTotal++;
        }

        const bot = botOverride || this.getAvailableRobot();
        this.stopBotTools(bot);
        bot.targetStation = null;
        bot.targetDrain = dr;
        bot.stageQueue.length = 0;
        bot.stageIndex = -1;
        bot.stageStarted = false;
        bot.stageTime = 0;
        bot.waitingSpeech = false;
        bot.departureDelay = 0;
        bot.state = 'to_drain';
        bot.waypoints = this._buildRouteToDrain(bot, dr);
        this.setRobotVisor(bot, 'scan_yellow');
        bot.statusText = `Desobstruindo ${dr.label}`;
        bot.bubbleText = `🌊 Emergência! Indo desobstruir bueiro!`;
        bot.bubbleStyle = 'stage';

        if (focusActive) {
            store.activeRobotIndex = this.robots.indexOf(bot);
        }
        this.cb.onTaskBar?.(`${bot.name}: 🌊 Indo desobstruir ${dr.label}`);
        this.cb.onChat?.(bot.name, `Rota de emergência para desobstruir o ${dr.label} e drenar o alagamento.`, 'bot');
        this.cb.onUIUpdate?.();
    }

    dispatchToStation(stationId) {
        const st = store.getStationById(stationId);
        if (!st) return;
        const qIdx = store.pendingMissionQueue.indexOf(st.id);
        if (qIdx !== -1) store.pendingMissionQueue.splice(qIdx, 1);

        const bot = this.getAvailableRobot();
        this.sendRobotToStation(bot, st, null, 0, true);
    }

    dispatchSingleAction(actionType) {
        if (actionType === 'bueiro') {
            this.dispatchToDrain(null, null, true);
            return;
        }

        let st = null;
        if (actionType === 'veneno') {
            st = store.stations.find(s => s.hasDengue) || store.stations[0];
            if (!st.hasDengue) {
                st.hasDengue = true;
                store.stats.dengueTotal++;
                const vis = this.stationVisuals[st.id];
                vis.saucerMat.color.setHex(0xef4444);
                vis.saucerMat.emissive.setHex(0x991b1b);
                vis.saucerMat.emissiveIntensity = 0.55;
                vis.potMosquitoes.visible = true;
            }
        } else if (actionType === 'rega') {
            st = store.stations.find(s => s.needsWater) || store.stations[1];
            if (!st.needsWater) {
                st.needsWater = true;
                store.stats.waterTotal++;
                this.stationVisuals[st.id].leavesMat.color.setHex(0x84cc16);
            }
        } else if (actionType === 'coleta') {
            st = store.stations.find(s => s.hasTrash) || store.stations[0];
            if (!st.hasTrash) {
                st.hasTrash = true;
                store.stats.trashTotal++;
                resetDebrisPileVisuals(st, this.stationVisuals);
            }
        }

        const bot = this.getAvailableRobot();
        this.sendRobotToStation(bot, st, [actionType, 'educar'], 0, true);
    }

    dispatchAllAgents() {
        store.pendingMissionQueue.length = 0;
        const stations = store.stations;

        stations.forEach((st, i) => {
            if (i < this.robots.length) {
                if (!st.hasTrash && i === 0) {
                    st.hasTrash = true;
                    store.stats.trashTotal++;
                    resetDebrisPileVisuals(st, this.stationVisuals);
                }
                this.sendRobotToStation(
                    this.robots[i],
                    st,
                    null,
                    i * ROBOT_SETTINGS.staggerDelaySec,
                    false
                );
            } else {
                store.pendingMissionQueue.push(st.id);
            }
        });

        store.activeRobotIndex = 0;
        this.cb.onToast?.('🚨 Mutirão completo! 4 agentes em campo e fila automática para todas as 6 casas.');
    }

    _tryAssignNextQueuedMission(bot) {
        // Prioriza bueiros entupidos se houver algum alagando a rua!
        const clogged = store.drains.find(d => d.isClogged && !this.robots.some(r => r.targetDrain === d));
        if (clogged) {
            this.dispatchToDrain(clogged.id, bot, false);
            return true;
        }

        while (store.pendingMissionQueue.length > 0) {
            const nextId = store.pendingMissionQueue.shift();
            const nextSt = store.getStationById(nextId);
            if (nextSt) {
                this.sendRobotToStation(bot, nextSt, null, 0, false);
                return true;
            }
        }
        return false;
    }

    _startDrainClearing(bot) {
        const dr = bot.targetDrain;
        bot.state = 'clearing_drain';
        bot.stageTime = 0;
        bot.waitingSpeech = true;
        this.stopBotTools(bot);
        this.setRobotVisor(bot, 'scan_yellow');
        bot.statusText = `Desobstruindo ${dr.label}`;
        bot.bubbleText = '🌊 Removendo lixo da boca de lobo para escoar a chuva!';
        bot.bubbleStyle = 'stage';
        this.cb.onTaskBar?.(`${bot.name}: 🌊 Desobstruindo ${dr.label}`);

        this.speech.enqueue(
            `Desobstruindo o bueiro na Avenida Principal. Removendo sacolas e garrafas para acabar com o alagamento.`,
            () => {
                if (dr.isClogged) {
                    dr.isClogged = false;
                    store.stats.drainsCleared++;
                }
                bot.hasCargo = true;
                bot.cargoGroup.visible = true;
                this.setRobotVisor(bot, 'happy_green');
                this.cb.onChat?.(bot.name, `${dr.label} desobstruído! Água escoando e resíduos recolhidos para o Ecoponto.`, 'bot');
                this.cb.onUIUpdate?.();
                bot.waitingSpeech = false;
            }
        );
        this.cb.onUIUpdate?.();
    }

    _updateDrainClearing(bot, dt, now) {
        const dr = bot.targetDrain;
        const dv = dr ? this.drainVisuals[dr.id] : null;
        bot.stageTime += dt;

        if (dv) {
            const desiredAngle = Math.atan2(
                dv.worldPos.x - bot.mesh.position.x,
                dv.worldPos.z - bot.mesh.position.z
            );
            bot.mesh.rotation.y = dampAngle(bot.mesh.rotation.y, desiredAngle, 8, dt);
            bot.collectBeam.visible = true;
            bot.collectBeam.position.set(dv.worldPos.x, 0.55, dv.worldPos.z);
        }

        bot.rightClaw.visible = true;
        bot.leftClaw.visible = true;
        bot.upperPivot.rotation.x = 0.35;
        bot.rightArm.rotation.x = -1.1 + Math.sin(now * 9) * 0.25;
        bot.leftArm.rotation.x = -1.1 - Math.sin(now * 9) * 0.25;

        if (!bot.waitingSpeech && bot.stageTime >= ROBOT_SETTINGS.minStageDurationSec.desobstruir) {
            this.stopBotTools(bot);
            bot.targetDrain = null;
            bot.state = 'to_ecoponto';
            bot.waypoints = this._buildRouteToEcoponto(bot);
            bot.statusText = 'Levando lixo do bueiro ao Ecoponto';
            bot.bubbleText = '♻️ Bueiro limpo! Levando lixo ao Ecoponto.';
            bot.bubbleStyle = 'stage';
            this.cb.onUIUpdate?.();
        }
    }

    _startCurrentStage(bot) {
        const st = bot.targetStation;
        const vis = this.stationVisuals[st.id];
        const stageKey = bot.stageQueue[bot.stageIndex];
        bot.stageStarted = true;
        bot.stageTime = 0;
        bot.waitingSpeech = true;
        this.stopBotTools(bot);

        if (stageKey === 'veneno') {
            this.setRobotVisor(bot, 'alert_red');
            bot.statusText = `Aplicando inseticida Bti na Casa ${st.number}`;
            bot.bubbleText = '🧪 Alerta! Aplicando larvicida Bti e eliminando mosquitos!';
            bot.bubbleStyle = 'stage';
            this.cb.onTaskBar?.(`${bot.name}: 🧪 Aplicando larvicida Bti na Casa ${st.number}`);
            this.cb.onChat?.(bot.name, `Aplicando larvicida biológico Bti na planta da Casa ${st.number}.`, 'bot');
            this.speech.enqueue(
                `Atenção na Casa ${st.number}. Detectei mosquitos e água parada no pratinho. Aplicando larvicida biológico Bti para eliminar o foco da dengue.`,
                () => {
                    if (st.hasDengue) {
                        st.hasDengue = false;
                        store.stats.dengueFixed++;
                    }
                    vis.saucerMat.color.setHex(0x22c55e);
                    vis.saucerMat.emissive.setHex(0x064e3b);
                    vis.saucerMat.emissiveIntensity = 0.1;
                    vis.potMosquitoes.visible = false;
                    this.setRobotVisor(bot, 'happy_green');
                    this.cb.onUIUpdate?.();
                    bot.waitingSpeech = false;
                }
            );
        } else if (stageKey === 'rega') {
            this.setRobotVisor(bot, 'water_blue');
            bot.statusText = `Regando planta da Casa ${st.number}`;
            bot.bubbleText = '💧 Regando a planta na dosagem exata!';
            bot.bubbleStyle = 'stage';
            this.cb.onTaskBar?.(`${bot.name}: 💧 Regando planta da Casa ${st.number}`);
            this.cb.onChat?.(bot.name, `Regando a planta da Casa ${st.number} sem deixar água acumulada.`, 'bot');
            this.speech.enqueue(
                `Regando a planta da Casa ${st.number} na medida exata para mantê-la saudável sem gerar água parada.`,
                () => {
                    if (st.needsWater) {
                        st.needsWater = false;
                        store.stats.watered++;
                    }
                    vis.leavesMat.color.setHex(0x15803d);
                    this.setRobotVisor(bot, 'happy_green');
                    this.cb.onUIUpdate?.();
                    bot.waitingSpeech = false;
                }
            );
        } else if (stageKey === 'coleta') {
            this.setRobotVisor(bot, 'scan_yellow');
            bot.statusText = `Coletando pneu e garrafas na Casa ${st.number}`;
            bot.bubbleText = '♻️ Virando o pneu para drenar água e recolhendo entulhos!';
            bot.bubbleStyle = 'stage';
            this.cb.onTaskBar?.(`${bot.name}: ♻️ Drenando pneu velho e coletando garrafas na Casa ${st.number}`);
            this.cb.onChat?.(bot.name, `Manipulando entulhos e drenando água parada do pneu na Casa ${st.number}.`, 'bot');
            this.speech.enqueue(
                `Iniciando a coleta de entulhos na Casa ${st.number}. Recolhendo garrafas, lata e virando o pneu velho para escorrer a água parada antes de levar ao Ecoponto.`,
                () => {
                    st.hasTrash = false;
                    vis.debrisPile.visible = false;
                    vis.debrisPile.userData.tireMosquitoes.visible = false;
                    vis.debrisPile.userData.tireDrainGroup.visible = false;
                    bot.hasCargo = true;
                    bot.cargoGroup.visible = true;
                    this.setRobotVisor(bot, 'happy_green');
                    this.cb.onUIUpdate?.();
                    bot.waitingSpeech = false;
                }
            );
        } else if (stageKey === 'educar') {
            this.setRobotVisor(bot, 'happy_green');
            vis.resident.userData.lookAtRobot = bot;
            bot.statusText = `Conversando com ${st.residentName}`;
            bot.bubbleText = `🗣️ ${st.botLine}`;
            bot.bubbleStyle = 'bot';
            this.cb.onTaskBar?.(`${bot.name}: 🗣️ Orientando ${st.residentName} sobre saneamento`);
            this.cb.onChat?.(bot.name, st.botLine, 'bot');
            this.speech.enqueue(st.botLine, () => {
                vis.resident.userData.isWaving = true;
                this.cb.onResidentBubble?.(st.id, `😊 ${st.residentName}: ${st.residentReply}`, 6.0);
                this.cb.onChat?.(st.residentName, st.residentReply, 'resident');
                this.speech.enqueue(st.residentReply, () => {
                    vis.resident.userData.isWaving = false;
                    vis.resident.userData.lookAtRobot = null;
                    this.cb.onResidentBubble?.(st.id, null, 0.8);
                    bot.waitingSpeech = false;
                });
            });
        }
        this.cb.onUIUpdate?.();
    }

    _startEcopontoUnload(bot) {
        bot.state = 'unloading';
        bot.unloadTime = 0;
        bot.waitingSpeech = true;
        this.stopBotTools(bot);
        this.setRobotVisor(bot, 'scan_yellow');
        bot.statusText = 'Descartando carga no Ecoponto Recife';
        bot.bubbleText = '♻️ Descartando pneu e garrafas no Ecoponto!';
        bot.bubbleStyle = 'stage';
        this.cb.onTaskBar?.(`${bot.name}: ♻️ Descartando entulhos no Ecoponto de Coleta Seletiva`);
        this.cb.onChat?.(bot.name, 'Cheguei ao Ecoponto Recife. Depositando pneu e recicláveis nos contêineres corretos.', 'bot');

        this.speech.enqueue(
            'Cheguei ao Ecoponto de Recife. Realizando o descarte correto do pneu e dos materiais recicláveis.',
            () => {
                if (bot.hasCargo) {
                    bot.hasCargo = false;
                    bot.cargoGroup.visible = false;
                    this.facilities.addDepositedTire();
                    store.stats.trashCollected++;
                    this.cb.onUIUpdate?.();
                }
                this.setRobotVisor(bot, 'happy_green');
                bot.waitingSpeech = false;
            }
        );
        this.cb.onUIUpdate?.();
    }

    _advanceRobotStage(bot) {
        this.stopBotTools(bot);
        const st = bot.targetStation;
        const vis = st ? this.stationVisuals[st.id] : null;
        if (vis) vis.resident.userData.lookAtRobot = null;

        bot.stageIndex++;
        if (bot.stageIndex >= bot.stageQueue.length) {
            if (bot.hasCargo) {
                bot.state = 'to_ecoponto';
                bot.waypoints = this._buildRouteToEcoponto(bot);
                this.setRobotVisor(bot, 'happy_green');
                bot.statusText = 'Levando entulhos ao Ecoponto Recife';
                bot.bubbleText = '♻️ Levando pneu e garrafas ao Ecoponto!';
                bot.bubbleStyle = 'stage';
                this.cb.onTaskBar?.(`${bot.name} está levando a carga coletada ao Ecoponto Recife`);
                this.cb.onUIUpdate?.();
                return;
            }

            if (this._tryAssignNextQueuedMission(bot)) return;

            bot.state = 'returning';
            bot.waypoints = this._buildReturnRoute(bot);
            this.setRobotVisor(bot, 'happy_green');
            bot.statusText = 'Retornando ao Posto USF Recife';
            bot.bubbleText = '✅ Missão concluída! Voltando ao Posto USF.';
            bot.bubbleStyle = 'bot';
            this.cb.onTaskBar?.(`${bot.name} concluiu a visita e está retornando ao Posto USF`);
            this.cb.onUIUpdate?.();
            return;
        }

        const nextStage = bot.stageQueue[bot.stageIndex];
        bot.stageStarted = false;
        bot.state = 'moving';
        bot.waypoints = [this._getStageStandPosition(st, vis, nextStage)];
    }

    _updateWorkAnimation(bot, dt, now) {
        const st = bot.targetStation;
        const vis = this.stationVisuals[st.id];
        const stageKey = bot.stageQueue[bot.stageIndex];
        bot.stageTime += dt;

        let lookTarget = vis.residentWorldPos;
        if (stageKey === 'veneno' || stageKey === 'rega') lookTarget = vis.potWorldPos;
        if (stageKey === 'coleta') lookTarget = vis.trashWorldPos;

        const desiredAngle = Math.atan2(
            lookTarget.x - bot.mesh.position.x,
            lookTarget.z - bot.mesh.position.z
        );
        bot.mesh.rotation.y = dampAngle(bot.mesh.rotation.y, desiredAngle, 8, dt);

        if (stageKey === 'veneno') {
            bot.leftArm.rotation.x = -0.85 + Math.sin(now * 7) * 0.08;
            bot.leftArm.rotation.z = 0.15;
            bot.mistGroup.visible = true;
            _nozzlePos.set(0.42, 0.86, 0.48).applyMatrix4(bot.mesh.matrixWorld);
            for (const m of bot.mistDrops) {
                const p = (m.phase + now * 1.45) % 1;
                m.mesh.position.lerpVectors(_nozzlePos, vis.potWorldPos, p);
                m.mesh.position.y += (1 - p) * 0.18 + 0.12;
                m.mesh.position.x += Math.cos(m.angle + now * 4) * p * 0.28;
                m.mesh.position.z += Math.sin(m.angle + now * 4) * p * 0.28;
                m.mesh.scale.setScalar(0.6 + p * 1.1);
            }
        } else if (stageKey === 'rega') {
            bot.rightArm.rotation.x = -0.95 + Math.sin(now * 5) * 0.06;
            bot.rightArm.rotation.z = -0.18;
            bot.waterGroup.visible = true;
            _spoutPos.set(-0.42, 0.92, 0.52).applyMatrix4(bot.mesh.matrixWorld);
            _plantTop.copy(vis.potWorldPos);
            _plantTop.y += 0.55;
            for (const d of bot.waterDrops) {
                const p = (d.phase + now * 1.9) % 1;
                d.mesh.position.lerpVectors(_spoutPos, _plantTop, p);
                d.mesh.position.y += Math.sin(p * Math.PI) * 0.28;
            }
        } else if (stageKey === 'coleta') {
            bot.rightClaw.visible = true;
            bot.leftClaw.visible = true;
            bot.collectBeam.visible = true;
            bot.collectBeam.position.set(vis.trashWorldPos.x, 0.65, vis.trashWorldPos.z);

            const pile = vis.debrisPile;
            const { tireGroup, tireWater, tireMosquitoes, tireDrainGroup, drainDrops, splashPuddle, smallItems } =
                pile.userData;
            const t = bot.stageTime;

            const pinch = 0.04 + Math.abs(Math.sin(now * 9)) * 0.055;
            bot.rcL.position.x = -pinch;
            bot.rcR.position.x = pinch;
            bot.lcL.position.x = -pinch;
            bot.lcR.position.x = pinch;

            if (t < 2.2) {
                tireDrainGroup.visible = false;
                bot.upperPivot.rotation.x = 0.42;
                bot.rightArm.rotation.x = -1.15 + Math.sin(now * 10) * 0.25;
                bot.leftArm.rotation.x = -1.15 - Math.sin(now * 10) * 0.25;
                smallItems.forEach((it, idx) => {
                    it.position.x = it.userData.basePos.x + Math.sin(now * 8 + idx) * 0.05;
                    it.rotation.y += dt * 2.5;
                });
            } else if (t < 4.6) {
                tireDrainGroup.visible = false;
                bot.upperPivot.rotation.x = 0.34;
                bot.rightArm.rotation.x = -1.05 + Math.sin(now * 7) * 0.2;
                bot.leftArm.rotation.x = -0.95;
                const progress = (t - 2.2) / 2.4;
                smallItems.forEach((it, idx) => {
                    const itemStart = idx / smallItems.length;
                    const localP = Math.max(0, Math.min(1, (progress - itemStart) * smallItems.length));
                    if (localP > 0 && localP < 1) {
                        it.position.y = it.userData.basePos.y + localP * 0.85;
                        it.scale.setScalar(1 - localP * 0.75);
                    } else if (localP >= 1) {
                        it.visible = false;
                    }
                });
            } else {
                const p3 = Math.min(1, (t - 4.6) / 2.8);
                bot.upperPivot.rotation.x = 0.28 * (1 - p3);
                bot.rightArm.rotation.x = -1.25;
                bot.leftArm.rotation.x = -1.25;

                const liftY = 0.12 + Math.sin(Math.min(1, p3 * 1.15) * Math.PI * 0.5) * 0.72;
                tireGroup.position.y = liftY;
                tireGroup.rotation.x = Math.min(1.55, p3 * 2.1);

                if (p3 > 0.22) tireMosquitoes.visible = false;

                if (p3 > 0.12 && p3 < 0.78) {
                    tireDrainGroup.visible = true;
                    const rimY = liftY - 0.12;
                    for (const dd of drainDrops) {
                        const dp = (dd.phase + now * 2.4) % 1;
                        dd.mesh.position.set(
                            dd.spreadX * (0.4 + dp * 0.9),
                            Math.max(0.03, rimY * (1 - dp * dp)),
                            0.14 + dd.spreadZ * dp + dp * 0.12
                        );
                    }
                    splashPuddle.scale.setScalar(Math.min(1.15, (p3 - 0.12) * 2.2));
                } else {
                    tireDrainGroup.visible = false;
                }

                tireWater.scale.setScalar(Math.max(0.01, 1 - p3 * 1.45));
                if (p3 > 0.76) {
                    tireWater.visible = false;
                    tireGroup.scale.setScalar(Math.max(0.05, 1 - (p3 - 0.76) * 4.0));
                    bot.cargoGroup.visible = true;
                }
            }
        } else if (stageKey === 'educar') {
            bot.rightArm.rotation.x = -0.5 + Math.sin(now * 4.5) * 0.18;
            bot.leftArm.rotation.x = -0.35 - Math.sin(now * 4.5) * 0.12;
        }

        const minTime =
            stageKey === 'coleta'
                ? ROBOT_SETTINGS.minStageDurationSec.coleta
                : ROBOT_SETTINGS.minStageDurationSec.default;
        if (!bot.waitingSpeech && bot.stageTime >= minTime) {
            this._advanceRobotStage(bot);
        }
    }

    _updateEcopontoUnload(bot, dt, now) {
        bot.unloadTime += dt;
        bot.mesh.rotation.y = dampAngle(bot.mesh.rotation.y, Math.PI, 8, dt);

        bot.rightClaw.visible = true;
        bot.leftClaw.visible = true;
        bot.upperPivot.rotation.x = 0.22 * Math.sin(now * 4);
        bot.rightArm.rotation.x = -1.05 + Math.sin(now * 6) * 0.2;
        bot.leftArm.rotation.x = -1.05 - Math.sin(now * 6) * 0.2;
        bot.collectBeam.visible = true;
        bot.collectBeam.position.set(ECOPONTO_CENTER.x + 1.8, 0.9, ECOPONTO_CENTER.z - 0.2);

        if (!bot.waitingSpeech && bot.unloadTime >= ROBOT_SETTINGS.minStageDurationSec.unload) {
            this.stopBotTools(bot);

            if (this._tryAssignNextQueuedMission(bot)) return;

            bot.state = 'returning';
            bot.waypoints = this._buildReturnRoute(bot);
            this.setRobotVisor(bot, 'happy_green');
            bot.statusText = 'Descarte concluído • Voltando ao Posto USF';
            bot.bubbleText = '✅ Entulhos descartados no Ecoponto! Voltando à base.';
            bot.bubbleStyle = 'bot';
            this.cb.onTaskBar?.(`${bot.name} concluiu o descarte no Ecoponto e retorna ao Posto USF`);
            this.cb.onUIUpdate?.();
        }
    }

    resetAll() {
        for (const bot of this.robots) {
            this.stopBotTools(bot);
            bot.mesh.position.copy(bot.homeBay);
            bot.mesh.rotation.y = 0;
            bot.upperPivot.position.y = 0.32;
            bot.headGroup.visible = true;
            bot.state = 'parked';
            bot.waypoints.length = 0;
            bot.targetStation = null;
            bot.targetDrain = null;
            bot.stageQueue.length = 0;
            bot.stageIndex = -1;
            bot.stageStarted = false;
            bot.stageTime = 0;
            bot.waitingSpeech = false;
            bot.departureDelay = 0;
            bot.hasCargo = false;
            bot.cargoGroup.visible = false;
            bot.statusText = 'Estacionado no Posto USF';
            bot.bubbleText = '';
            this.setRobotVisor(bot, 'idle');
        }
    }

    update(dt, now) {
        const { waypointThreshold, repelRadius, yieldRadius } = ROBOT_SETTINGS;

        for (let idx = 0; idx < this.robots.length; idx++) {
            const bot = this.robots[idx];
            const isTransit =
                bot.state === 'moving' ||
                bot.state === 'to_drain' ||
                bot.state === 'to_ecoponto' ||
                bot.state === 'returning';

            if (isTransit && bot.departureDelay > 0) {
                bot.departureDelay = Math.max(0, bot.departureDelay - dt);
                if (bot.departureDelay === 0 && bot.targetStation) {
                    bot.statusText = `Indo para Casa ${bot.targetStation.number} (${bot.targetStation.residentName})`;
                    bot.bubbleText = `🚀 A caminho da Casa ${bot.targetStation.number}!`;
                    this.cb.onUIUpdate?.();
                }
            } else if (isTransit) {
                if (bot.waypoints.length > 0) {
                    const wp = bot.waypoints[0];
                    _toWp.subVectors(wp, bot.mesh.position);
                    _toWp.y = 0;
                    const dist = _toWp.length();

                    if (dist < waypointThreshold) {
                        bot.mesh.position.x = wp.x;
                        bot.mesh.position.z = wp.z;
                        bot.waypoints.shift();
                    } else {
                        _toWp.divideScalar(dist);

                        let speedFactor = 1.0;
                        _repel.set(0, 0, 0);
                        for (let j = 0; j < this.robots.length; j++) {
                            if (j === idx) continue;
                            const other = this.robots[j];
                            if (other.state === 'parked') continue;

                            _delta.subVectors(bot.mesh.position, other.mesh.position);
                            _delta.y = 0;
                            const dBot = _delta.length();
                            if (dBot > 0.001 && dBot < repelRadius) {
                                _repel.addScaledVector(_delta.divideScalar(dBot), (repelRadius - dBot) * 0.65);
                                if (j < idx && dBot < yieldRadius) speedFactor = 0.45;
                            }
                        }

                        _moveDir.copy(_toWp).add(_repel).normalize();
                        bot.mesh.position.addScaledVector(_moveDir, bot.moveSpeed * speedFactor * dt);

                        const ang = Math.atan2(_moveDir.x, _moveDir.z);
                        bot.mesh.rotation.y = dampAngle(bot.mesh.rotation.y, ang, 10, dt);
                        bot.upperPivot.position.y = 0.32 + Math.abs(Math.sin(now * 10)) * 0.03;
                    }
                } else {
                    bot.upperPivot.position.y = 0.32;
                    if (bot.state === 'moving') {
                        bot.state = 'working';
                        this._startCurrentStage(bot);
                    } else if (bot.state === 'to_drain') {
                        this._startDrainClearing(bot);
                    } else if (bot.state === 'to_ecoponto') {
                        this._startEcopontoUnload(bot);
                    } else if (bot.state === 'returning') {
                        if (!this._tryAssignNextQueuedMission(bot)) {
                            bot.state = 'parked';
                            bot.mesh.rotation.y = 0;
                            this.setRobotVisor(bot, 'idle');
                            bot.statusText = 'Estacionado no Posto USF';
                            bot.bubbleText = '';
                            this.cb.onUIUpdate?.();
                        }
                    }
                }
            } else if (bot.state === 'working') {
                this._updateWorkAnimation(bot, dt, now);
            } else if (bot.state === 'clearing_drain') {
                this._updateDrainClearing(bot, dt, now);
            } else if (bot.state === 'unloading') {
                this._updateEcopontoUnload(bot, dt, now);
            }
        }
    }
}
