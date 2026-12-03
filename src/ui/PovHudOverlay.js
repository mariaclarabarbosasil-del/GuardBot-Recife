import { ECOPONTO_CENTER } from '../config/constants.js';
import { projectToScreen } from '../utils/math.js';
import { store } from '../state/store.js';

const MAX_BOXES = 10;
const _pt = { x: 0, y: 0, visible: false };
const _candidates = [];

/**
 * Overlay tático de Visão Computacional (estilo YOLO / Exterminador Sanitário)
 * para o modo Câmera POV em 1ª Pessoa (Robôs e Drones LiDAR).
 */
export class PovHudOverlay {
    constructor({ onCycleUnit, onToggleFilter, onExitPov } = {}) {
        this.root = document.getElementById('pov-hud');
        this.boxesLayer = document.getElementById('pov-boxes-layer');
        this.unitLabel = document.getElementById('pov-unit-label');
        this.telemetryText = document.getElementById('pov-telemetry');
        this.filterBtn = document.getElementById('pov-filter-btn');
        this.canvasContainer = document.getElementById('canvas-container');

        this.boxPool = [];
        this._initBoxPool();

        document.getElementById('pov-prev-btn')?.addEventListener('click', () => onCycleUnit?.(-1));
        document.getElementById('pov-next-btn')?.addEventListener('click', () => onCycleUnit?.(1));
        this.filterBtn?.addEventListener('click', () => onToggleFilter?.());
        document.getElementById('pov-exit-btn')?.addEventListener('click', () => onExitPov?.());
    }

    _initBoxPool() {
        if (!this.boxesLayer) return;
        this.boxesLayer.textContent = '';
        for (let i = 0; i < MAX_BOXES; i++) {
            const box = document.createElement('div');
            box.className = 'yolo-box hidden';

            const tag = document.createElement('div');
            tag.className = 'yolo-tag';
            box.appendChild(tag);

            this.boxesLayer.appendChild(box);
            this.boxPool.push({ box, tag, visible: false, lastTone: '', lastLabel: '' });
        }
    }

    syncMode() {
        const active = store.cameraMode === 'pov';
        this.root?.classList.toggle('hidden', !active);

        if (this.canvasContainer) {
            this.canvasContainer.classList.toggle('pov-thermal', active && store.povFilter === 'thermal');
            this.canvasContainer.classList.toggle('pov-cyber', active && store.povFilter === 'cyber');
        }
        if (this.root) {
            this.root.classList.toggle('hud-thermal', active && store.povFilter === 'thermal');
        }
        if (this.filterBtn) {
            this.filterBtn.textContent = store.povFilter === 'thermal' ? '🔥 Térmico' : '💠 Cyber IA';
        }

        if (!active) {
            for (const slot of this.boxPool) {
                if (slot.visible) {
                    slot.box.classList.add('hidden');
                    slot.visible = false;
                }
            }
        }
    }

    update(camera, robots, drones, stationVisuals, drainVisuals) {
        if (store.cameraMode !== 'pov' || !this.root) return;

        // Telemetria da unidade ativa
        const isDrone = store.povTargetType === 'drone';
        const unit = isDrone
            ? (drones[store.activeDroneIndex] || drones[0])
            : (robots[store.activeRobotIndex] || robots[0]);

        if (unit && this.unitLabel && this.telemetryText) {
            const headingDeg = Math.round((((unit.mesh.rotation.y * 180) / Math.PI) % 360 + 360) % 360);
            const alt = unit.mesh.position.y.toFixed(1);
            const weather = store.liveWeather;

            this.unitLabel.textContent = isDrone
                ? `🚁 DRONE LIDAR • ${unit.name}`
                : `🤖 AGENTE POV • ${unit.name}`;

            this.telemetryText.textContent =
                `HDG ${String(headingDeg).padStart(3, '0')}° | ALT ${alt}m | ` +
                `${weather.temperature}°C | MARÉ ${weather.tideMeters.toFixed(1)}m | ` +
                `${unit.statusText}`;
        }

        // Coleta candidatos 3D visíveis para projeção de bounding boxes YOLO
        _candidates.length = 0;
        const camPos = camera.position;
        const maxRange = isDrone ? 34 : 24;

        for (const st of store.stations) {
            const vis = stationVisuals[st.id];
            if (!vis) continue;

            if (st.hasDengue) {
                const dist = camPos.distanceTo(vis.potWorldPos);
                if (dist > 1.0 && dist < maxRange) {
                    _candidates.push({
                        pos: vis.potWorldPos,
                        yOff: 0.48,
                        dist,
                        tone: 'danger',
                        label: `FOCO AEDES [98.4%] • ${dist.toFixed(1)}m`,
                        size: 1.05
                    });
                }
            }
            if (st.hasTrash) {
                const dist = camPos.distanceTo(vis.trashWorldPos);
                if (dist > 1.0 && dist < maxRange) {
                    _candidates.push({
                        pos: vis.trashWorldPos,
                        yOff: 0.35,
                        dist,
                        tone: 'warn',
                        label: `PNEU/ENTULHO [96.2%] • ${dist.toFixed(1)}m`,
                        size: 1.25
                    });
                }
            }
            if (st.needsWater && !st.hasDengue) {
                const dist = camPos.distanceTo(vis.potWorldPos);
                if (dist > 1.0 && dist < maxRange) {
                    _candidates.push({
                        pos: vis.potWorldPos,
                        yOff: 0.45,
                        dist,
                        tone: 'info',
                        label: `PLANTA SECA [91.8%] • ${dist.toFixed(1)}m`,
                        size: 0.95
                    });
                }
            }
            const resDist = camPos.distanceTo(vis.residentWorldPos);
            if (resDist > 1.2 && resDist < 15) {
                _candidates.push({
                    pos: vis.residentWorldPos,
                    yOff: 1.05,
                    dist: resDist,
                    tone: 'safe',
                    label: `MORADOR: ${st.residentName.toUpperCase()} • ${resDist.toFixed(1)}m`,
                    size: 1.3
                });
            }
        }

        for (const dr of store.drains) {
            if (!dr.isClogged) continue;
            const dv = drainVisuals?.[dr.id];
            if (!dv) continue;
            const dist = camPos.distanceTo(dv.worldPos);
            if (dist > 1.0 && dist < maxRange) {
                _candidates.push({
                    pos: dv.worldPos,
                    yOff: 0.25,
                    dist,
                    tone: 'flood',
                    label: `BUEIRO ALAGADO [95.7%] • ${dist.toFixed(1)}m`,
                    size: 1.4
                });
            }
        }

        const ecoDist = camPos.distanceTo(ECOPONTO_CENTER);
        if (ecoDist > 2.5 && ecoDist < 28) {
            _candidates.push({
                pos: ECOPONTO_CENTER,
                yOff: 1.6,
                dist: ecoDist,
                tone: 'safe',
                label: `ECOPONTO RECIFE • ${ecoDist.toFixed(1)}m`,
                size: 2.2
            });
        }

        // Ordena pelos alvos mais próximos e projeta no pool fixo de caixas
        _candidates.sort((a, b) => a.dist - b.dist);

        let used = 0;
        for (let i = 0; i < _candidates.length && used < MAX_BOXES; i++) {
            const c = _candidates[i];
            projectToScreen(c.pos, c.yOff, camera, _pt);
            if (!_pt.visible) continue;
            if (_pt.x < 40 || _pt.x > window.innerWidth - 40 || _pt.y < 60 || _pt.y > window.innerHeight - 85) {
                continue;
            }

            const slot = this.boxPool[used++];
            const pxSize = Math.max(46, Math.min(180, (c.size * 520) / Math.max(2.2, c.dist)));
            const w = pxSize;
            const h = pxSize * 0.85;

            if (!slot.visible || slot.lastTone !== c.tone) {
                slot.box.className = `yolo-box yolo-${c.tone}`;
                slot.lastTone = c.tone;
                slot.visible = true;
            }
            if (slot.lastLabel !== c.label) {
                slot.tag.textContent = c.label;
                slot.lastLabel = c.label;
            }

            slot.box.style.width = `${w.toFixed(0)}px`;
            slot.box.style.height = `${h.toFixed(0)}px`;
            slot.box.style.transform = `translate3d(${(_pt.x - w * 0.5).toFixed(1)}px, ${(_pt.y - h * 0.5).toFixed(1)}px, 0)`;
        }

        for (let i = used; i < MAX_BOXES; i++) {
            const slot = this.boxPool[i];
            if (slot.visible) {
                slot.box.classList.add('hidden');
                slot.visible = false;
            }
        }
    }
}
