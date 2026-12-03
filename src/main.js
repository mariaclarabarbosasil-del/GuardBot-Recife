import { Engine } from './core/Engine.js';
import { CameraController } from './core/CameraController.js';
import { InteractionManager } from './core/InteractionManager.js';
import { SpeechService } from './services/SpeechService.js';
import { fetchRecifeLiveWeather } from './services/WeatherService.js';
import { SkyAndWeather } from './world/SkyAndWeather.js';
import { buildCityInfrastructure } from './world/CityBuilder.js';
import { buildVegetation } from './world/VegetationBuilder.js';
import { buildFacilities } from './world/FacilitiesBuilder.js';
import { buildHouses } from './world/HousesBuilder.js';
import { CapibaribeEcosystem } from './world/CapibaribeEcosystem.js';
import { RobotManager } from './entities/RobotManager.js';
import { DroneManager } from './entities/DroneManager.js';
import { UIManager } from './ui/UIManager.js';
import { PovHudOverlay } from './ui/PovHudOverlay.js';
import { store } from './state/store.js';

function bootstrap() {
    const container = document.getElementById('canvas-container');
    const engine = new Engine(container);
    const speech = new SpeechService();
    const skyWeather = new SkyAndWeather(engine);

    let ui = null;
    let povHud = null;
    let robotManager = null;
    let droneManager = null;
    let riverEco = null;

    const cameraCtrl = new CameraController(engine.camera, engine.renderer.domElement, {
        onModeChanged: mode => {
            ui?.syncCameraButtons(mode);
            povHud?.syncMode();
        }
    });

    const interaction = new InteractionManager(
        engine.camera,
        engine.renderer.domElement,
        cameraCtrl,
        {
            onSelectRobot: idx => {
                store.activeRobotIndex = idx;
                store.povTargetType = 'robot';
                cameraCtrl.setMode('follow');
                ui.showToast(`🤖 Seguindo ${robotManager.robots[idx].name}`);
            },
            onSelectStation: stationId => {
                robotManager.dispatchToStation(stationId);
                store.povTargetType = 'robot';
                cameraCtrl.setMode('follow');
            },
            onSelectDrain: drainId => {
                robotManager.dispatchToDrain(drainId);
                store.povTargetType = 'robot';
                cameraCtrl.setMode('follow');
            },
            onSelectDrone: droneIdx => {
                store.activeDroneIndex = droneIdx;
                store.povTargetType = 'drone';
                cameraCtrl.setMode('pov');
                ui.showToast(`🚁 Visão POV LiDAR — ${droneManager.drones[droneIdx].name}`);
            }
        }
    );

    // Construção modular da cidade de Recife
    const cityEnv = buildCityInfrastructure(engine.scene, engine.maxAnisotropy, interaction);
    const vegetation = buildVegetation(engine.scene);
    const facilities = buildFacilities(engine.scene);
    const houses = buildHouses(engine.scene, interaction);

    riverEco = new CapibaribeEcosystem(engine.scene, cityEnv.riverMesh, {
        onRiverCleaned: total => {
            ui?.renderHUD(robotManager.robots, droneManager.drones);
            if (total === 1 || total % 3 === 0) {
                ui?.addChatMessage(
                    'EcoBarco Capibaribe',
                    `Recolhi ${total} lotes de plástico flutuante no Rio Capibaribe! As capivaras agradecem.`,
                    'bot'
                );
            }
        }
    });

    droneManager = new DroneManager(engine.scene, interaction, {
        onToast: msg => ui?.showToast(msg),
        onChat: (sender, text, type) => ui?.addChatMessage(sender, text, type),
        onLidarDetect: (drone, st) => {
            ui?.addChatMessage(
                `🛰️ ${drone.name} (LiDAR)`,
                `Mapeamento térmico confirmou foco/entulho na Casa ${st.number} (${st.residentName}). Coordenadas enviadas à USF!`,
                'bot'
            );
            ui?.renderHUD(robotManager.robots, droneManager.drones);
        }
    });

    povHud = new PovHudOverlay({
        onCycleUnit: dir => {
            // Alterna ciclicamente entre os 4 Robôs + 2 Drones LiDAR
            const totalRobots = robotManager.robots.length;
            const totalDrones = droneManager.drones.length;
            const total = totalRobots + totalDrones;
            let flatIdx =
                store.povTargetType === 'robot'
                    ? store.activeRobotIndex
                    : totalRobots + store.activeDroneIndex;
            flatIdx = (flatIdx + dir + total) % total;

            if (flatIdx < totalRobots) {
                store.povTargetType = 'robot';
                store.activeRobotIndex = flatIdx;
            } else {
                store.povTargetType = 'drone';
                store.activeDroneIndex = flatIdx - totalRobots;
            }
            povHud.syncMode();
        },
        onToggleFilter: () => {
            store.povFilter = store.povFilter === 'cyber' ? 'thermal' : 'cyber';
            povHud.syncMode();
        },
        onExitPov: () => cameraCtrl.setMode('city')
    });

    ui = new UIManager({
        onCameraMode: mode => {
            if (mode === 'pov' && store.cameraMode !== 'pov') {
                store.povTargetType = 'robot';
            }
            cameraCtrl.setMode(mode);
        },
        onSyncLiveWeather: async () => {
            ui.syncLiveButton(true);
            const live = await fetchRecifeLiveWeather();
            store.liveWeather = {
                synced: true,
                temperature: live.temperature,
                windSpeed: live.windSpeed,
                precipitation: live.precipitation,
                conditionLabel: live.conditionLabel,
                tideMeters: live.tideMeters,
                updatedAt: live.updatedAt
            };
            store.tideLevel = live.tideNormalized;

            skyWeather.setNightMode(live.isNight);
            ui.syncNightButton();

            skyWeather.setRainActive(live.isRaining);
            ui.syncRainButton();

            if (live.isRaining) {
                store.triggerRainOutbreak();
                houses.syncAllStationsVisuals();
                riverEco.spawnStormDebris();
            }

            ui.syncLiveButton(false);
            ui.renderHUD(robotManager.robots, droneManager.drones);

            const summary =
                `📡 Recife Ao Vivo (${live.updatedAt}): ${live.temperature}°C, ${live.conditionLabel}, ` +
                `Maré ${live.tideMeters.toFixed(1)}m (${live.isNight ? 'Noite' : 'Dia'}).`;
            ui.showToast(summary);
            ui.addChatMessage('Gêmeo Digital Recife', summary, 'bot');
        },
        onToggleNight: () => {
            skyWeather.setNightMode(!store.isNight);
            ui.syncNightButton();
            ui.showToast(
                store.isNight
                    ? '🌙 Anoiteceu em Recife! Postes, ponte, janelas e heliponto acesos.'
                    : '☀️ Amanheceu em Recife! Iluminação solar restaurada.'
            );
        },
        onToggleRain: () => {
            const nextRain = !store.rainActive;
            skyWeather.setRainActive(nextRain);
            ui.syncRainButton();

            if (nextRain) {
                store.triggerRainOutbreak();
                houses.syncAllStationsVisuals();
                riverEco.spawnStormDebris();
                ui.showToast('🌧️ Alerta APAC Recife: Bueiros entupidos alagando a avenida, maré subindo e novos focos!');
                ui.addChatMessage(
                    'Alerta APAC',
                    'Chuva forte em Recife elevou a maré do Capibaribe, entupiu 4 bueiros e gerou focos de água parada!',
                    'bot'
                );
            } else {
                ui.showToast('☀️ Chuva encerrada! Sol voltando a brilhar em Recife.');
            }
            ui.renderHUD(robotManager.robots, droneManager.drones);
        },
        onToggleVoice: () => {
            store.voiceEnabled = !store.voiceEnabled;
            if (!store.voiceEnabled && 'speechSynthesis' in window) {
                try {
                    window.speechSynthesis.cancel();
                } catch {
                    // Ignora
                }
            }
            ui.syncVoiceButton();
        },
        onToggleDrones: () => {
            droneManager.toggleSwarmPatrol();
            ui.renderHUD(robotManager.robots, droneManager.drones);
        },
        onReset: () => {
            speech.clear();
            ui.closeAllMenus();
            store.resetState();
            skyWeather.setRainActive(false);
            skyWeather.setNightMode(false);
            ui.syncRainButton();
            ui.syncNightButton();

            houses.syncAllStationsVisuals();
            facilities.clearDepositedTires();
            riverEco.reset();
            droneManager.reset();
            robotManager.resetAll();
            ui.resetBubbles();

            cameraCtrl.setMode('city');
            ui.clearChat();
            ui.addChatMessage(
                'Sistema USF',
                'Simulação reiniciada! Frota, Drones LiDAR, Ecobarco, bueiros e focos restaurados.',
                'bot'
            );
            ui.setTaskBar('Simulação reiniciada • Posto USF, Drones LiDAR & Ecobarco prontos');
            ui.renderHUD(robotManager.robots, droneManager.drones);
            ui.showToast('🔄 Simulação reiniciada com sucesso!');
        },
        onDispatchAll: () => {
            robotManager.dispatchAllAgents();
            cameraCtrl.setMode('city');
        },
        onDispatchAction: actionType => {
            robotManager.dispatchSingleAction(actionType);
            store.povTargetType = 'robot';
            cameraCtrl.setMode('follow');
        },
        onFocusRobot: idx => {
            store.activeRobotIndex = idx;
            store.povTargetType = 'robot';
            cameraCtrl.setMode('follow');
        },
        onFocusDrone: idx => {
            store.activeDroneIndex = idx;
            store.povTargetType = 'drone';
            cameraCtrl.setMode('pov');
        },
        onDispatchStation: stationId => {
            robotManager.dispatchToStation(stationId);
            store.povTargetType = 'robot';
            cameraCtrl.setMode('follow');
        }
    });

    robotManager = new RobotManager(
        engine.scene,
        houses.stationVisuals,
        cityEnv.drainVisuals,
        facilities,
        speech,
        interaction,
        {
            onUIUpdate: () => ui.renderHUD(robotManager.robots, droneManager.drones),
            onTaskBar: text => ui.setTaskBar(text),
            onChat: (sender, text, type) => ui.addChatMessage(sender, text, type),
            onToast: msg => ui.showToast(msg),
            onResidentBubble: (stationId, text, durationSec) =>
                ui.setResidentBubble(stationId, text, durationSec)
        }
    );

    ui.initBubbles(robotManager.robots, store.stations);
    ui.renderHUD(robotManager.robots, droneManager.drones);
    ui.addChatMessage(
        'Sistema USF',
        'Gêmeo Digital de Recife ativo! Experimente: 👁️ POV IA (Visão Computacional), 📡 Recife Ao Vivo, 🚁 Drones LiDAR e 🌊 Rio (Ecobarco + Capivaras).',
        'bot'
    );

    // Pré-compila os shaders antes do primeiro frame para evitar engasgos iniciais
    if (typeof engine.renderer.compileAsync === 'function') {
        engine.renderer.compileAsync(engine.scene, engine.camera).catch(() => {});
    }

    // Loop de animação principal (gerenciado por renderer.setAnimationLoop + THREE.Timer)
    engine.startLoop((dt, elapsed) => {
        skyWeather.update(dt, elapsed, cityEnv);
        facilities.updateHelipad(elapsed);
        vegetation.updateWind(elapsed);
        houses.updateAnimations(dt, elapsed);
        riverEco.update(dt, elapsed);
        droneManager.update(dt, elapsed);
        robotManager.update(dt, elapsed);
        cameraCtrl.update(
            robotManager.robots,
            droneManager.drones,
            houses.stationVisuals,
            cityEnv.drainVisuals,
            vegetation.occludableTrees
        );
        ui.updateBubbles(dt, engine.camera, robotManager.robots, houses.stationVisuals);
        povHud.update(
            engine.camera,
            robotManager.robots,
            droneManager.drones,
            houses.stationVisuals,
            cityEnv.drainVisuals
        );
    });
}

bootstrap();
