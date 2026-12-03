import * as THREE from 'three';

const PICKABLE_LAYER = 1;

/**
 * Gerencia seleção 3D direta (Raycasting otimizado com Layers) para casas, robôs, drones e bueiros.
 */
export class InteractionManager {
    constructor(camera, domElement, cameraController, { onSelectRobot, onSelectStation, onSelectDrain, onSelectDrone } = {}) {
        this.camera = camera;
        this.domElement = domElement;
        this.cameraController = cameraController;
        this.onSelectRobot = onSelectRobot;
        this.onSelectStation = onSelectStation;
        this.onSelectDrain = onSelectDrain;
        this.onSelectDrone = onSelectDrone;

        this.raycaster = new THREE.Raycaster();
        this.raycaster.layers.set(PICKABLE_LAYER);
        this.pointer = new THREE.Vector2();
        this.pickables = [];

        this._bindEvents();
    }

    registerPickable(object3D, payload) {
        object3D.traverse(node => {
            if (node.isMesh) {
                node.layers.enable(PICKABLE_LAYER);
                node.userData.pickPayload = payload;
                this.pickables.push(node);
            }
        });
    }

    _updatePointer(event) {
        const rect = this.domElement.getBoundingClientRect();
        this.pointer.set(
            ((event.clientX - rect.left) / rect.width) * 2 - 1,
            -((event.clientY - rect.top) / rect.height) * 2 + 1
        );
    }

    _raycast(event) {
        this._updatePointer(event);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObjects(this.pickables, false);
        return hits.length > 0 ? hits[0].object.userData.pickPayload : null;
    }

    _bindEvents() {
        this.domElement.addEventListener('pointermove', e => {
            if (e.buttons !== 0) {
                this.domElement.classList.remove('cursor-pointer');
                return;
            }
            const hit = this._raycast(e);
            this.domElement.classList.toggle('cursor-pointer', Boolean(hit));
        });

        this.domElement.addEventListener('pointerup', e => {
            if (e.button !== 0 || this.cameraController.wasDragGesture()) return;
            const payload = this._raycast(e);
            if (!payload) return;

            if (payload.type === 'robot') {
                this.onSelectRobot?.(payload.robotIndex);
            } else if (payload.type === 'station') {
                this.onSelectStation?.(payload.stationId);
            } else if (payload.type === 'drain') {
                this.onSelectDrain?.(payload.drainId);
            } else if (payload.type === 'drone') {
                this.onSelectDrone?.(payload.droneIndex);
            }
        });
    }
}
