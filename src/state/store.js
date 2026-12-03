import { STATION_DEFINITIONS } from '../config/stationsData.js';

function createInitialStationsState() {
    return STATION_DEFINITIONS.map(def => ({
        ...def,
        hasDengue: def.initialState.hasDengue,
        needsWater: def.initialState.needsWater,
        hasTrash: def.initialState.hasTrash
    }));
}

export const store = {
    cameraMode: 'city', // 'city' | 'post' | 'follow'
    activeRobotIndex: 0,
    rainActive: false,
    rainBlend: 0,
    voiceEnabled: true,
    openMenu: null,
    stats: {
        dengueFixed: 0,
        dengueTotal: STATION_DEFINITIONS.filter(s => s.initialState.hasDengue).length,
        watered: 0,
        waterTotal: STATION_DEFINITIONS.filter(s => s.initialState.needsWater).length,
        trashCollected: 0,
        trashTotal: STATION_DEFINITIONS.filter(s => s.initialState.hasTrash).length
    },
    stations: createInitialStationsState(),
    pendingMissionQueue: [],

    getStationById(id) {
        return this.stations.find(s => s.id === id) || null;
    },

    /**
     * Ativa novos focos de dengue nas casas que estavam limpas (ex.: Chuva APAC)
     * mantendo o total consistente sem inflar contadores de casas que já tinham foco.
     */
    triggerRainOutbreak() {
        for (const st of this.stations) {
            if (!st.hasDengue) {
                st.hasDengue = true;
                this.stats.dengueTotal++;
            }
        }
    },

    resetState() {
        this.cameraMode = 'city';
        this.activeRobotIndex = 0;
        this.rainActive = false;
        this.openMenu = null;
        this.pendingMissionQueue.length = 0;

        for (const st of this.stations) {
            st.hasDengue = st.initialState.hasDengue;
            st.needsWater = st.initialState.needsWater;
            st.hasTrash = st.initialState.hasTrash;
        }

        this.stats.dengueFixed = 0;
        this.stats.dengueTotal = STATION_DEFINITIONS.filter(s => s.initialState.hasDengue).length;
        this.stats.watered = 0;
        this.stats.waterTotal = STATION_DEFINITIONS.filter(s => s.initialState.needsWater).length;
        this.stats.trashCollected = 0;
        this.stats.trashTotal = STATION_DEFINITIONS.filter(s => s.initialState.hasTrash).length;
    }
};
