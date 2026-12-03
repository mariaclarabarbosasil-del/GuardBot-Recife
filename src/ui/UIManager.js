import { projectToScreen } from '../utils/math.js';
import { store } from '../state/store.js';

const _screenPt = { x: 0, y: 0, visible: false };

export class UIManager {
    constructor({
        onCameraMode,
        onToggleRain,
        onToggleNight,
        onSyncLiveWeather,
        onToggleVoice,
        onToggleDrones,
        onReset,
        onDispatchAll,
        onDispatchAction,
        onFocusRobot,
        onFocusDrone,
        onDispatchStation
    }) {
        this.handlers = {
            onCameraMode,
            onToggleRain,
            onToggleNight,
            onSyncLiveWeather,
            onToggleVoice,
            onToggleDrones,
            onReset,
            onDispatchAll,
            onDispatchAction,
            onFocusRobot,
            onFocusDrone,
            onDispatchStation
        };

        this.els = {
            bubblesLayer: document.getElementById('bubbles-layer'),
            toastBox: document.getElementById('toast-box'),
            toastText: document.getElementById('toast-text'),
            statDengue: document.getElementById('stat-dengue'),
            statDengueTotal: document.getElementById('stat-dengue-total'),
            statWater: document.getElementById('stat-water'),
            statWaterTotal: document.getElementById('stat-water-total'),
            statTrash: document.getElementById('stat-trash'),
            statTrashTotal: document.getElementById('stat-trash-total'),
            statRiver: document.getElementById('stat-river'),
            btnLive: document.getElementById('btn-live'),
            btnNight: document.getElementById('btn-night'),
            btnRain: document.getElementById('btn-rain'),
            btnVoice: document.getElementById('btn-voice'),
            btnReset: document.getElementById('btn-reset'),
            btnDrones: document.getElementById('btn-drones'),
            taskLabel: document.getElementById('task-label'),
            fleetList: document.getElementById('fleet-list'),
            housesList: document.getElementById('houses-list'),
            chatLog: document.getElementById('chat-log'),
            camButtons: {
                city: document.getElementById('cam-city'),
                post: document.getElementById('cam-post'),
                river: document.getElementById('cam-river'),
                follow: document.getElementById('cam-follow'),
                pov: document.getElementById('cam-pov')
            },
            menus: {
                fleet: document.getElementById('menu-fleet'),
                houses: document.getElementById('menu-houses'),
                chat: document.getElementById('menu-chat')
            },
            tabs: {
                fleet: document.getElementById('tab-fleet'),
                houses: document.getElementById('tab-houses'),
                chat: document.getElementById('tab-chat')
            }
        };

        this.toastTimeout = null;
        this.robotBubbles = new Map();
        this.residentBubbles = new Map();

        this._bindEvents();
    }

    initBubbles(robots, stations) {
        this.els.bubblesLayer.textContent = '';
        this.robotBubbles.clear();
        this.residentBubbles.clear();

        for (const bot of robots) {
            const el = document.createElement('div');
            el.className = 'bubble-3d bubble-bot hidden';
            this.els.bubblesLayer.appendChild(el);
            this.robotBubbles.set(bot.id, {
                el,
                lastText: '',
                lastClass: 'bubble-3d bubble-bot hidden',
                visible: false
            });
        }

        for (const st of stations) {
            const el = document.createElement('div');
            el.className = 'bubble-3d bubble-resident hidden';
            this.els.bubblesLayer.appendChild(el);
            this.residentBubbles.set(st.id, {
                el,
                text: '',
                lastText: '',
                timer: 0,
                visible: false
            });
        }
    }

    _bindEvents() {
        for (const [mode, btn] of Object.entries(this.els.camButtons)) {
            btn?.addEventListener('click', () => this.handlers.onCameraMode?.(mode));
        }

        this.els.btnLive?.addEventListener('click', () => this.handlers.onSyncLiveWeather?.());
        this.els.btnNight?.addEventListener('click', () => this.handlers.onToggleNight?.());
        this.els.btnRain?.addEventListener('click', () => this.handlers.onToggleRain?.());
        this.els.btnVoice?.addEventListener('click', () => this.handlers.onToggleVoice?.());
        this.els.btnReset?.addEventListener('click', () => this.handlers.onReset?.());

        document.querySelectorAll('[data-toggle-drones]').forEach(btn => {
            btn.addEventListener('click', () => this.handlers.onToggleDrones?.());
        });

        document.querySelectorAll('[data-dispatch-all]').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllMenus();
                this.handlers.onDispatchAll?.();
            });
        });

        document.querySelectorAll('[data-dispatch-action]').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-dispatch-action');
                this.closeAllMenus();
                this.handlers.onDispatchAction?.(action);
            });
        });

        document.querySelectorAll('[data-toggle-menu]').forEach(btn => {
            btn.addEventListener('click', () => {
                const menuName = btn.getAttribute('data-toggle-menu');
                this.toggleMenuPanel(menuName);
            });
        });

        document.querySelectorAll('[data-close-menus]').forEach(btn => {
            btn.addEventListener('click', () => this.closeAllMenus());
        });

        // Event delegation para robôs e drones na lista da frota
        this.els.fleetList?.addEventListener('click', e => {
            const droneBtn = e.target.closest('[data-drone-index]');
            if (droneBtn) {
                const idx = Number(droneBtn.getAttribute('data-drone-index'));
                this.closeAllMenus();
                this.handlers.onFocusDrone?.(idx);
                return;
            }
            const botBtn = e.target.closest('[data-robot-index]');
            if (botBtn) {
                const idx = Number(botBtn.getAttribute('data-robot-index'));
                this.closeAllMenus();
                this.handlers.onFocusRobot?.(idx);
            }
        });

        this.els.housesList?.addEventListener('click', e => {
            const btn = e.target.closest('[data-station-id]');
            if (!btn) return;
            const id = btn.getAttribute('data-station-id');
            this.closeAllMenus();
            this.handlers.onDispatchStation?.(id);
        });

        window.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                if (store.openMenu) {
                    this.closeAllMenus();
                } else if (store.cameraMode === 'pov') {
                    this.handlers.onCameraMode?.('city');
                }
            }
        });
    }

    syncCameraButtons(mode = store.cameraMode) {
        for (const [m, el] of Object.entries(this.els.camButtons)) {
            if (!el) continue;
            if (m === 'pov') {
                el.className =
                    m === mode
                        ? 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-cyan-500 text-slate-950 shadow'
                        : 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-400/40 text-cyan-200';
            } else {
                el.className =
                    m === mode
                        ? 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-sky-500 text-white'
                        : 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200';
            }
        }
    }

    syncRainButton() {
        if (!this.els.btnRain) return;
        this.els.btnRain.className = store.rainActive
            ? 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-sky-500 text-white shadow'
            : 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200';
    }

    syncNightButton() {
        if (!this.els.btnNight) return;
        this.els.btnNight.textContent = store.isNight ? '☀️ Dia' : '🌙 Noite';
        this.els.btnNight.className = store.isNight
            ? 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-indigo-500 text-white shadow'
            : 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200';
    }

    syncLiveButton(loading = false) {
        if (!this.els.btnLive) return;
        if (loading) {
            this.els.btnLive.textContent = '📡 Sincronizando...';
            return;
        }
        const lw = store.liveWeather;
        this.els.btnLive.textContent = lw.synced
            ? `📡 ${lw.temperature}°C • Maré ${lw.tideMeters.toFixed(1)}m`
            : '📡 Recife Ao Vivo';
    }

    syncVoiceButton() {
        if (!this.els.btnVoice) return;
        this.els.btnVoice.textContent = store.voiceEnabled ? '🔊 Voz' : '🔇 Mudo';
        this.els.btnVoice.className = store.voiceEnabled
            ? 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200'
            : 'btn-pill text-[11px] font-semibold px-2 py-1 rounded-full bg-white/10 text-slate-300';
    }

    toggleMenuPanel(name) {
        const target = store.openMenu === name ? null : name;
        this.closeAllMenus();
        store.openMenu = target;
        if (target) {
            this.els.menus[target]?.classList.remove('hidden');
            this.els.tabs[target]?.classList.add('ring-2', 'ring-sky-400');
        }
    }

    closeAllMenus() {
        for (const key of ['fleet', 'houses', 'chat']) {
            this.els.menus[key]?.classList.add('hidden');
            this.els.tabs[key]?.classList.remove('ring-2', 'ring-sky-400');
        }
        store.openMenu = null;
    }

    setTaskBar(text) {
        if (this.els.taskLabel) {
            this.els.taskLabel.textContent = text;
        }
    }

    showToast(msg) {
        if (!this.els.toastBox || !this.els.toastText) return;
        this.els.toastText.textContent = msg;
        this.els.toastBox.classList.remove('opacity-0');
        if (this.toastTimeout) clearTimeout(this.toastTimeout);
        this.toastTimeout = setTimeout(() => {
            this.els.toastBox.classList.add('opacity-0');
        }, 3800);
    }

    addChatMessage(sender, text, type = 'bot') {
        if (!this.els.chatLog) return;
        const wrapper = document.createElement('div');
        wrapper.className =
            type === 'resident'
                ? 'bg-emerald-500/20 border border-emerald-400/30 rounded-xl px-2.5 py-1.5 text-emerald-100'
                : 'bg-white/10 border border-white/10 rounded-xl px-2.5 py-1.5 text-slate-100';

        const senderSpan = document.createElement('span');
        senderSpan.className = `font-bold ${type === 'resident' ? 'text-emerald-300' : 'text-sky-300'}`;
        senderSpan.textContent = `${sender}: `;

        wrapper.appendChild(senderSpan);
        wrapper.appendChild(document.createTextNode(text));
        this.els.chatLog.appendChild(wrapper);
        this.els.chatLog.scrollTop = this.els.chatLog.scrollHeight;
    }

    clearChat() {
        if (this.els.chatLog) {
            this.els.chatLog.textContent = '';
        }
    }

    setResidentBubble(stationId, text, durationSec) {
        const entry = this.residentBubbles.get(stationId);
        if (!entry) return;
        if (text !== null) entry.text = text;
        entry.timer = durationSec;
    }

    resetBubbles() {
        for (const entry of this.robotBubbles.values()) {
            entry.el.classList.add('hidden');
            entry.visible = false;
        }
        for (const entry of this.residentBubbles.values()) {
            entry.timer = 0;
            entry.el.classList.add('hidden');
            entry.visible = false;
        }
    }

    renderHUD(robots, drones = []) {
        this.els.statDengue.textContent = String(store.stats.dengueFixed);
        this.els.statDengueTotal.textContent = String(store.stats.dengueTotal);
        this.els.statWater.textContent = String(store.stats.watered);
        this.els.statWaterTotal.textContent = String(store.stats.waterTotal);
        this.els.statTrash.textContent = String(store.stats.trashCollected);
        this.els.statTrashTotal.textContent = String(store.stats.trashTotal);
        if (this.els.statRiver) {
            this.els.statRiver.textContent = String(store.stats.riverCleaned);
        }

        // Lista da Frota (Robôs Terrestres + Drones LiDAR)
        const fleetFrag = document.createDocumentFragment();
        robots.forEach((r, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-robot-index', String(i));
            btn.className = 'text-left p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition';

            const topRow = document.createElement('div');
            topRow.className = 'flex items-center justify-between';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'font-bold text-xs text-sky-300';
            nameSpan.textContent = `🤖 ${r.name}`;

            const badge = document.createElement('span');
            const badgeClass =
                r.state === 'parked'
                    ? 'bg-emerald-500/25 text-emerald-200'
                    : r.hasCargo
                        ? 'bg-emerald-400/30 text-emerald-100'
                        : 'bg-amber-500/25 text-amber-200';
            badge.className = `text-[10px] px-1.5 py-0.5 rounded-full ${badgeClass}`;
            badge.textContent = r.state === 'parked' ? 'No Posto' : r.hasCargo ? '♻️ Carga' : 'Em Ação';

            topRow.append(nameSpan, badge);

            const statusDiv = document.createElement('div');
            statusDiv.className = 'text-[10px] text-slate-300 mt-1 truncate';
            statusDiv.textContent = r.statusText;

            btn.append(topRow, statusDiv);
            fleetFrag.appendChild(btn);
        });

        drones.forEach((d, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-drone-index', String(i));
            btn.className = 'text-left p-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/25 transition';

            const topRow = document.createElement('div');
            topRow.className = 'flex items-center justify-between';

            const nameSpan = document.createElement('span');
            nameSpan.className = 'font-bold text-xs text-cyan-300';
            nameSpan.textContent = `🚁 ${d.name}`;

            const badge = document.createElement('span');
            badge.className = 'text-[10px] px-1.5 py-0.5 rounded-full bg-cyan-500/30 text-cyan-100';
            badge.textContent = d.state === 'parked' ? 'Heliponto' : 'POV LiDAR';

            topRow.append(nameSpan, badge);

            const statusDiv = document.createElement('div');
            statusDiv.className = 'text-[10px] text-slate-300 mt-1 truncate';
            statusDiv.textContent = d.statusText;

            btn.append(topRow, statusDiv);
            fleetFrag.appendChild(btn);
        });
        this.els.fleetList.replaceChildren(fleetFrag);

        // Lista de Casas
        const housesFrag = document.createDocumentFragment();
        for (const st of store.stations) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('data-station-id', st.id);
            btn.className =
                'text-left p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 transition flex flex-col gap-1';

            const topRow = document.createElement('div');
            topRow.className = 'flex items-center justify-between';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'font-bold text-xs text-white';
            titleSpan.textContent = `🏠 Casa ${st.number} • ${st.residentName}`;

            const streetSpan = document.createElement('span');
            streetSpan.className = 'text-[10px] text-slate-300';
            streetSpan.textContent = st.street;

            topRow.append(titleSpan, streetSpan);

            const tagsRow = document.createElement('div');
            tagsRow.className = 'flex flex-wrap gap-1 text-[10px]';

            const addTag = (cls, label) => {
                const t = document.createElement('span');
                t.className = `px-1.5 py-0.5 rounded-full ${cls}`;
                t.textContent = label;
                tagsRow.appendChild(t);
            };

            if (st.hasDengue) {
                addTag('bg-rose-500/30 text-rose-200', '🦟 Foco Dengue');
            } else {
                addTag('bg-emerald-500/20 text-emerald-300', '✓ Sem Foco');
            }
            if (st.needsWater) addTag('bg-sky-500/30 text-sky-200', '💧 Regar');
            if (st.hasTrash) addTag('bg-amber-500/30 text-amber-200', '🛞 Pneu/Garrafas');
            if (st.lidarMarked) addTag('bg-cyan-500/30 text-cyan-200', '🛰️ LiDAR');

            btn.append(topRow, tagsRow);
            housesFrag.appendChild(btn);
        }
        this.els.housesList.replaceChildren(housesFrag);
    }

    updateBubbles(dt, camera, robots, stationVisuals) {
        const hideForPov = store.cameraMode === 'pov';

        for (const st of store.stations) {
            const rb = this.residentBubbles.get(st.id);
            const vis = stationVisuals[st.id];
            if (!rb || !vis) continue;

            if (rb.timer > 0) {
                rb.timer -= dt;
                if (hideForPov) {
                    if (rb.visible) {
                        rb.el.classList.add('hidden');
                        rb.visible = false;
                    }
                    continue;
                }
                projectToScreen(vis.residentWorldPos, 1.95, camera, _screenPt);
                if (_screenPt.visible) {
                    if (!rb.visible) {
                        rb.el.classList.remove('hidden');
                        rb.visible = true;
                    }
                    if (rb.lastText !== rb.text) {
                        rb.el.textContent = rb.text;
                        rb.lastText = rb.text;
                    }
                    rb.el.style.transform = `translate3d(${_screenPt.x.toFixed(1)}px, ${_screenPt.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
                } else if (rb.visible) {
                    rb.el.classList.add('hidden');
                    rb.visible = false;
                }
            } else if (rb.visible) {
                rb.el.classList.add('hidden');
                rb.visible = false;
            }
        }

        for (const bot of robots) {
            const bb = this.robotBubbles.get(bot.id);
            if (!bb) continue;

            if (!hideForPov && bot.bubbleText && bot.state !== 'parked') {
                projectToScreen(bot.mesh.position, 2.08, camera, _screenPt);
                if (_screenPt.visible) {
                    const desiredClass = `bubble-3d ${bot.bubbleStyle === 'stage' ? 'bubble-stage' : 'bubble-bot'}`;
                    if (bb.lastClass !== desiredClass || !bb.visible) {
                        bb.el.className = desiredClass;
                        bb.lastClass = desiredClass;
                        bb.visible = true;
                    }
                    if (bb.lastText !== bot.bubbleText) {
                        bb.el.textContent = bot.bubbleText;
                        bb.lastText = bot.bubbleText;
                    }
                    bb.el.style.transform = `translate3d(${_screenPt.x.toFixed(1)}px, ${_screenPt.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
                } else if (bb.visible) {
                    bb.el.classList.add('hidden');
                    bb.lastClass = 'bubble-3d hidden';
                    bb.visible = false;
                }
            } else if (bb.visible) {
                bb.el.classList.add('hidden');
                bb.lastClass = 'bubble-3d hidden';
                bb.visible = false;
            }
        }
    }
}
