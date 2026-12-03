import * as THREE from 'three';
import { CAMERA_PRESETS, CAMERA_LIMITS, ECOPONTO_CENTER } from '../config/constants.js';
import { store } from '../state/store.js';

// Vetores temporários reutilizados (zero alocação por frame)
const _panRight = new THREE.Vector3();
const _panForward = new THREE.Vector3();
const _midPoint = new THREE.Vector3();
const _desiredCam = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _povForward = new THREE.Vector3();

export class CameraController {
    constructor(camera, domElement, { onModeChanged } = {}) {
        this.camera = camera;
        this.domElement = domElement;
        this.onModeChanged = onModeChanged;

        this.target = CAMERA_PRESETS.city.target.clone();
        this.desiredTarget = CAMERA_PRESETS.city.target.clone();
        this.theta = CAMERA_PRESETS.city.theta;
        this.phi = CAMERA_PRESETS.city.phi;
        this.radius = CAMERA_PRESETS.city.radius;
        this.desiredTheta = this.theta;
        this.desiredPhi = this.phi;
        this.desiredRadius = this.radius;

        this.activePointers = new Map();
        this.lastPinchDist = 0;
        this.isPanning = false;
        this.pointerMovedDist = 0;

        this._bindEvents();
        this.updateFromSpherical();
    }

    setMode(mode) {
        store.cameraMode = mode;
        const preset = CAMERA_PRESETS[mode];
        if (preset) {
            this.desiredTarget.copy(preset.target);
            this.desiredTheta = preset.theta;
            this.desiredPhi = preset.phi;
            this.desiredRadius = preset.radius;
        }
        this.onModeChanged?.(mode);
    }

    _breakFollowModeIfActive() {
        if (store.cameraMode === 'follow') {
            store.cameraMode = 'city';
            this.onModeChanged?.('city');
        }
    }

    _bindEvents() {
        const el = this.domElement;
        el.addEventListener('contextmenu', e => e.preventDefault());

        el.addEventListener('pointerdown', e => {
            if (store.cameraMode === 'pov') return;
            this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (this.activePointers.size === 1) {
                this.pointerMovedDist = 0;
                this.isPanning = e.button === 2 || e.shiftKey;
            } else if (this.activePointers.size === 2) {
                const pts = Array.from(this.activePointers.values());
                this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            }
        });

        window.addEventListener('pointermove', e => {
            if (store.cameraMode === 'pov' || !this.activePointers.has(e.pointerId)) return;
            const prev = this.activePointers.get(e.pointerId);
            const dx = e.clientX - prev.x;
            const dy = e.clientY - prev.y;
            prev.x = e.clientX;
            prev.y = e.clientY;

            this.pointerMovedDist += Math.hypot(dx, dy);
            if (this.pointerMovedDist > 4) {
                this._breakFollowModeIfActive();
            }

            if (this.activePointers.size === 1) {
                if (this.isPanning) {
                    const panSpeed = this.desiredRadius * 0.0014;
                    _panRight.set(Math.cos(this.theta), 0, -Math.sin(this.theta));
                    _panForward.set(-Math.sin(this.theta), 0, -Math.cos(this.theta));
                    this.desiredTarget.addScaledVector(_panRight, -dx * panSpeed);
                    this.desiredTarget.addScaledVector(_panForward, dy * panSpeed);
                } else {
                    this.desiredTheta -= dx * 0.0065;
                    this.desiredPhi = THREE.MathUtils.clamp(
                        this.desiredPhi - dy * 0.0065,
                        CAMERA_LIMITS.minPhi,
                        CAMERA_LIMITS.maxPhi
                    );
                }
            } else if (this.activePointers.size === 2) {
                const pts = Array.from(this.activePointers.values());
                const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                this.desiredRadius = THREE.MathUtils.clamp(
                    this.desiredRadius - (dist - this.lastPinchDist) * 0.08,
                    CAMERA_LIMITS.minRadius,
                    CAMERA_LIMITS.maxRadius
                );
                this.lastPinchDist = dist;
            }
        });

        const endPointer = e => {
            this.activePointers.delete(e.pointerId);
            if (this.activePointers.size === 0) {
                this.isPanning = false;
            }
        };
        window.addEventListener('pointerup', endPointer);
        window.addEventListener('pointercancel', endPointer);

        el.addEventListener('wheel', e => {
            if (store.cameraMode === 'pov') return;
            e.preventDefault();
            this._breakFollowModeIfActive();
            this.desiredRadius = THREE.MathUtils.clamp(
                this.desiredRadius + e.deltaY * 0.03,
                CAMERA_LIMITS.minRadius,
                CAMERA_LIMITS.maxRadius
            );
        }, { passive: false });
    }

    wasDragGesture() {
        return this.pointerMovedDist > 6;
    }

    updateFromSpherical() {
        const sinPhi = Math.sin(this.phi);
        this.camera.position.set(
            this.target.x + this.radius * sinPhi * Math.sin(this.theta),
            this.target.y + this.radius * Math.cos(this.phi),
            this.target.z + this.radius * sinPhi * Math.cos(this.theta)
        );
        this.camera.lookAt(this.target);
    }

    update(robots, drones, stationVisuals, drainVisuals, occludableTrees) {
        // Garante que a cabeça de todos os robôs esteja visível fora do modo POV
        for (let i = 0; i < robots.length; i++) {
            const hideHead =
                store.cameraMode === 'pov' &&
                store.povTargetType === 'robot' &&
                i === store.activeRobotIndex;
            if (robots[i].headGroup) {
                robots[i].headGroup.visible = !hideHead;
            }
        }

        if (store.cameraMode === 'pov') {
            if (store.povTargetType === 'drone' && drones && drones.length > 0) {
                const activeDrone = drones[store.activeDroneIndex] || drones[0];
                const yaw = activeDrone.mesh.rotation.y;
                _povForward.set(Math.sin(yaw), -0.68, Math.cos(yaw)).normalize();

                _desiredCam.set(
                    activeDrone.mesh.position.x,
                    activeDrone.mesh.position.y - 0.32,
                    activeDrone.mesh.position.z
                );
                _desiredTarget.copy(_desiredCam).addScaledVector(_povForward, 12);

                this.camera.position.lerp(_desiredCam, 0.25);
                this.target.lerp(_desiredTarget, 0.22);
                this.camera.lookAt(this.target);
            } else if (robots.length > 0) {
                const activeBot = robots[store.activeRobotIndex] || robots[0];
                const yaw = activeBot.mesh.rotation.y;
                const sinY = Math.sin(yaw);
                const cosY = Math.cos(yaw);

                const headBobY = activeBot.upperPivot.position.y - 0.32;
                _desiredCam.set(
                    activeBot.mesh.position.x + sinY * 0.26,
                    activeBot.mesh.position.y + 1.36 + headBobY,
                    activeBot.mesh.position.z + cosY * 0.26
                );

                // Se estiver trabalhando, olha suavemente para o alvo; senão olha à frente
                const st = activeBot.targetStation;
                const vis = st ? stationVisuals[st.id] : null;
                const activeStageKey =
                    activeBot.stageQueue && activeBot.stageIndex >= 0 && activeBot.stageStarted
                        ? activeBot.stageQueue[activeBot.stageIndex]
                        : '';

                if (activeBot.state === 'clearing_drain' && activeBot.targetDrain && drainVisuals?.[activeBot.targetDrain.id]) {
                    _desiredTarget.copy(drainVisuals[activeBot.targetDrain.id].worldPos);
                    _desiredTarget.y = 0.25;
                } else if (activeBot.state === 'working' && vis && activeStageKey) {
                    if (activeStageKey === 'coleta') {
                        _desiredTarget.copy(vis.trashWorldPos);
                        _desiredTarget.y = 0.45;
                    } else if (activeStageKey === 'veneno' || activeStageKey === 'rega') {
                        _desiredTarget.copy(vis.potWorldPos);
                        _desiredTarget.y = 0.55;
                    } else {
                        _desiredTarget.copy(vis.residentWorldPos);
                        _desiredTarget.y = 1.35;
                    }
                } else {
                    _desiredTarget.set(
                        _desiredCam.x + sinY * 9.0,
                        _desiredCam.y - 0.65,
                        _desiredCam.z + cosY * 9.0
                    );
                }

                this.camera.position.lerp(_desiredCam, 0.35);
                this.target.lerp(_desiredTarget, 0.22);
                this.camera.lookAt(this.target);
            }
        } else if (store.cameraMode === 'follow' && robots.length > 0) {
            const activeBot = robots[store.activeRobotIndex] || robots[0];
            const st = activeBot.targetStation;
            const vis = st ? stationVisuals[st.id] : null;
            const activeStageKey =
                activeBot.stageQueue && activeBot.stageIndex >= 0 && activeBot.stageStarted
                    ? activeBot.stageQueue[activeBot.stageIndex]
                    : '';

            if (activeBot.state === 'unloading') {
                _midPoint.copy(activeBot.mesh.position).lerp(ECOPONTO_CENTER, 0.42);
                _midPoint.y = 1.0;
                this.target.lerp(_midPoint, 0.1);
                _desiredCam.copy(activeBot.mesh.position).add(_camOffset.set(3.4, 2.5, 4.2));
                this.camera.position.lerp(_desiredCam, 0.08);
                this.camera.lookAt(this.target);
            } else if (activeBot.state === 'clearing_drain' && activeBot.targetDrain && drainVisuals?.[activeBot.targetDrain.id]) {
                _midPoint.copy(activeBot.mesh.position).lerp(drainVisuals[activeBot.targetDrain.id].worldPos, 0.45);
                _midPoint.y = 0.45;
                this.target.lerp(_midPoint, 0.12);
                _desiredCam.copy(activeBot.mesh.position).add(_camOffset.set(2.2, 2.2, 3.0 * activeBot.targetDrain.facingDir));
                this.camera.position.lerp(_desiredCam, 0.09);
                this.camera.lookAt(this.target);
            } else if (activeBot.state === 'working' && st && vis && activeStageKey) {
                _midPoint.copy(activeBot.mesh.position);

                if (activeStageKey === 'coleta') {
                    _midPoint.lerp(vis.trashWorldPos, 0.45);
                    _midPoint.y = 0.55;
                    _camOffset.set(1.85, 1.8, 2.3 * st.facingZ);
                } else if (activeStageKey === 'veneno' || activeStageKey === 'rega') {
                    _midPoint.lerp(vis.potWorldPos, 0.45);
                    _midPoint.y = 0.65;
                    _camOffset.set(2.0, 1.9, 2.6 * st.facingZ);
                } else {
                    _midPoint.lerp(vis.residentWorldPos, 0.5);
                    _midPoint.y = 1.05;
                    _camOffset.set(2.1, 2.0, 2.8 * st.facingZ);
                }

                this.target.lerp(_midPoint, 0.12);
                _desiredCam.copy(activeBot.mesh.position).add(_camOffset);
                this.camera.position.lerp(_desiredCam, 0.09);
                this.camera.lookAt(this.target);
            } else {
                const openSideZ = activeBot.mesh.position.z > 10 ? -1 : 1;
                _desiredTarget.copy(activeBot.mesh.position);
                _desiredTarget.y += 1.0;
                this.target.lerp(_desiredTarget, 0.09);
                _desiredCam.copy(activeBot.mesh.position).add(_camOffset.set(1.5, 3.1, 3.8 * openSideZ));
                this.camera.position.lerp(_desiredCam, 0.07);
                this.camera.lookAt(this.target);
            }
        } else {
            this.target.lerp(this.desiredTarget, 0.1);
            this.theta += (this.desiredTheta - this.theta) * 0.12;
            this.phi += (this.desiredPhi - this.phi) * 0.12;
            this.radius += (this.desiredRadius - this.radius) * 0.12;
            this.updateFromSpherical();
        }

        // Anti-oclusão inteligente das árvores no modo Seguir
        const ax = this.camera.position.x;
        const az = this.camera.position.z;
        const bx = this.target.x;
        const bz = this.target.z;
        const abx = bx - ax;
        const abz = bz - az;
        const abLenSq = abx * abx + abz * abz || 0.0001;

        for (const tree of occludableTrees) {
            if (store.cameraMode !== 'follow') {
                tree.visible = true;
                continue;
            }
            const px = tree.position.x;
            const pz = tree.position.z;
            const t = ((px - ax) * abx + (pz - az) * abz) / abLenSq;
            const clampedT = Math.max(0, Math.min(1, t));
            const cx = ax + abx * clampedT;
            const cz = az + abz * clampedT;
            const distLine = Math.hypot(px - cx, pz - cz);
            const distCam = Math.hypot(px - ax, pz - az);
            tree.visible = !((t > -0.15 && t < 0.95 && distLine < 2.6) || distCam < 2.6);
        }
    }
}
