import { Engine } from './core/Engine.js';
import { CameraController } from './core/CameraController.js';
import { InteractionManager } from './core/InteractionManager.js';
import { SpeechService } from './services/SpeechService.js';
import { SkyAndWeather } from './world/SkyAndWeather.js';
import { buildCityInfrastructure } from './world/CityBuilder.js';
import { buildVegetation } from './world/VegetationBuilder.js';
import { buildFacilities } from './world/FacilitiesBuilder.js';
import { buildHouses } from './world/HousesBuilder.js';
import { RobotManager } from './entities/RobotManager.js';
import { UIManager } from './ui/UIManager.js';
import { store } from './state/store.js';

function bootstrap() {
    const container = document.getElementById('canvas-container');
    const engine = new Engine(container);
    const speech = new SpeechService();
    const skyWeather = new SkyAndWeather(engine);

    let ui = null;
    let robotManager = null;

    const cameraCtrl = new CameraController(engine.camera, engine.renderer.domElement, {
        onModeChanged: mode => ui?.syncCameraButtons(mode)
    });

    const interaction = new InteractionManager(
        engine.camera,
        engine.renderer.domElement,
        cameraCtrl,
        {
            onSelectRobot: idx => {
                store.activeRobotIndex = idx;
                cameraCtrl.setMode('follow');
                ui.showToast(`🤖 Seguindo ${robotManager.robots[idx].name}`);
            },
            onSelectStation: stationId => {
                robotManager.dispatchToStation(stationId);
                cameraCtrl.setMode('follow');
            }
        }
    );

    // Construção modular da cidade de Recife
    const { roadMaterials, streetLightRefs } = buildCityInfrastructure(engine.scene, engine.maxAnisotropy);
    const vegetation = buildVegetation(engine.scene);
    const facilities = buildFacilities(engine.scene);
    const houses = buildHouses(engine.scene, interaction);

    ui = new UIManager({
        onCameraMode: mode => cameraCtrl.setMode(mode),
        onToggleRain: () => {
            const nextRain = !store.rainActive;
            skyWeather.setRainActive(nextRain);
            ui.syncRainButton();

            if (nextRain) {
                store.triggerRainOutbreak();
                houses.syncAllStationsVisuals();
                ui.showToast('🌧️ Alerta APAC Recife: Tempo fechado, postes acesos e novos focos com mosquitos!');
                ui.addChatMessage(
                    'Alerta APAC',
                    'Chuva forte em Recife escureceu o céu, acendeu os postes e gerou focos de água parada!',
                    'bot'
                );
            } else {
                ui.showToast('☀️ Chuva encerrada! Sol voltando a brilhar em Recife.');
            }
            ui.renderHUD(robotManager.robots);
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
        onReset: () => {
            speech.clear();
            ui.closeAllMenus();
            store.resetState();
            skyWeather.setRainActive(false);
            ui.syncRainButton();

            houses.syncAllStationsVisuals();
            facilities.clearDepositedTires();
            robotManager.resetAll();
            ui.resetBubbles();

            cameraCtrl.setMode('city');
            ui.clearChat();
            ui.addChatMessage(
                'Sistema USF',
                'Simulação reiniciada! Todos os focos, mosquitos, plantas, entulhos e agentes restaurados.',
                'bot'
            );
            ui.setTaskBar('Simulação reiniciada • Posto USF & Ecoponto prontos');
            ui.renderHUD(robotManager.robots);
            ui.showToast('🔄 Simulação reiniciada com sucesso!');
        },
        onDispatchAll: () => {
            robotManager.dispatchAllAgents();
            cameraCtrl.setMode('city');
        },
        onDispatchAction: actionType => {
            robotManager.dispatchSingleAction(actionType);
            cameraCtrl.setMode('follow');
        },
        onFocusRobot: idx => {
            store.activeRobotIndex = idx;
            cameraCtrl.setMode('follow');
        },
        onDispatchStation: stationId => {
            robotManager.dispatchToStation(stationId);
            cameraCtrl.setMode('follow');
        }
    });

    robotManager = new RobotManager(
        engine.scene,
        houses.stationVisuals,
        facilities,
        speech,
        interaction,
        {
            onUIUpdate: () => ui.renderHUD(robotManager.robots),
            onTaskBar: text => ui.setTaskBar(text),
            onChat: (sender, text, type) => ui.addChatMessage(sender, text, type),
            onToast: msg => ui.showToast(msg),
            onResidentBubble: (stationId, text, durationSec) =>
                ui.setResidentBubble(stationId, text, durationSec)
        }
    );

    ui.initBubbles(robotManager.robots, store.stations);
    ui.renderHUD(robotManager.robots);
    ui.addChatMessage(
        'Sistema USF',
        'Posto ACS Recife, Ecoponto e Ponte do Capibaribe prontos com 4 agentes online. Dica: clique em qualquer casa ou robô 3D!',
        'bot'
    );

    // Pré-compila os shaders antes do primeiro frame para evitar engasgos iniciais
    if (typeof engine.renderer.compileAsync === 'function') {
        engine.renderer.compileAsync(engine.scene, engine.camera).catch(() => {});
    }

    // Loop de animação principal (gerenciado por renderer.setAnimationLoop + THREE.Timer)
    engine.startLoop((dt, elapsed) => {
        skyWeather.update(dt, roadMaterials, streetLightRefs);
        vegetation.updateWind(elapsed);
        houses.updateAnimations(dt, elapsed);
        robotManager.update(dt, elapsed);
        cameraCtrl.update(robotManager.robots, houses.stationVisuals, vegetation.occludableTrees);
        ui.updateBubbles(dt, engine.camera, robotManager.robots, houses.stationVisuals);
    });
}

bootstrap();
