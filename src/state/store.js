import { STATION_DEFINITIONS } from '../config/stationsData.js';
import { INTERACTIVE_DRAINS } from '../config/constants.js';

function createInitialStationsState() {
    return STATION_DEFINITIONS.map(def => ({
        ...def,
        hasDengue: def.initialState.hasDengue,
        needsWater: def.initialState.needsWater,
        hasTrash: def.initialState.hasTrash,
        lidarMarked: false
    }));
}

function createInitialDrainsState() {
    return INTERACTIVE_DRAINS.map(def => ({
        ...def,
        isClogged: false,
        floodLevel: 0
    }));
}

export const store = {
    cameraMode: 'city', // 'city' | 'post' | 'river' | 'follow' | 'pov'
    activeRobotIndex: 0,
    povTargetType: 'robot', // 'robot' | 'drone'
    activeDroneIndex: 0,
    povFilter: 'cyber', // 'cyber' | 'thermal'

    rainActive: false,
    rainBlend: 0,
    isNight: false,
    nightBlend: 0,
    tideLevel: 0.35, // 0 = maré baixa, 1 = maré cheia
    liveWeather: {
        synced: false,
        temperature: 29,
        windSpeed: 14,
        precipitation: 0,
        conditionLabel: 'Ensolarado (Recife)',
        tideMeters: 1.4,
        updatedAt: null
    },

    voiceEnabled: true,
    openMenu: null,
    stats: {
        dengueFixed: 0,
        dengueTotal: STATION_DEFINITIONS.filter(s => s.initialState.hasDengue).length,
        watered: 0,
        waterTotal: STATION_DEFINITIONS.filter(s => s.initialState.needsWater).length,
        trashCollected: 0,
        trashTotal: STATION_DEFINITIONS.filter(s => s.initialState.hasTrash).length,
        riverCleaned: 0,
        drainsCleared: 0,
        drainsTotal: 0,
        lidarScans: 0
    },

    stations: createInitialStationsState(),
    drains: createInitialDrainsState(),
    pendingMissionQueue: [],

    getStationById(id) {
        return this.stations.find(s => s.id === id) || null;
    },

    getDrainById(id) {
        return this.drains.find(d => d.id === id) || null;
    },

    triggerRainOutbreak() {
        for (const st of this.stations) {
            if (!st.hasDengue) {
                st.hasDengue = true;
                this.stats.dengueTotal++;
            }
        }
        // Chuva forte também entope bueiros com lixo arrastado
        for (const dr of this.drains) {
            if (!dr.isClogged) {
                dr.isClogged = true;
                this.stats.drainsTotal++;
            }
        }
    },

    resetState() {
        this.cameraMode = 'city';
        this.activeRobotIndex = 0;
        this.povTargetType = 'robot';
        this.activeDroneIndex = 0;
        this.povFilter = 'cyber';
        this.rainActive = false;
        this.isNight = false;
        this.tideLevel = 0.35;
        this.openMenu = null;
        this.pendingMissionQueue.length = 0;

        for (const st of this.stations) {
            st.hasDengue = st.initialState.hasDengue;
            st.needsWater = st.initialState.needsWater;
            st.hasTrash = st.initialState.hasTrash;
            st.lidarMarked = false;
        }

        for (const dr of this.drains) {
            dr.isClogged = false;
            dr.floodLevel = 0;
        }

        this.stats.dengueFixed = 0;
        this.stats.dengueTotal = STATION_DEFINITIONS.filter(s => s.initialState.hasDengue).length;
        this.stats.watered = 0;
        this.stats.waterTotal = STATION_DEFINITIONS.filter(s => s.initialState.needsWater).length;
        this.stats.trashCollected = 0;
        this.stats.trashTotal = STATION_DEFINITIONS.filter(s => s.initialState.hasTrash).length;
        this.stats.riverCleaned = 0;
        this.stats.drainsCleared = 0;
        this.stats.drainsTotal = 0;
        this.stats.lidarScans = 0;
    }
};
