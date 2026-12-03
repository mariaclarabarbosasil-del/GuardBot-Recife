import { store } from '../state/store.js';

export class SpeechService {
    constructor() {
        this.queue = [];
        this.isSpeaking = false;
        this.safetyTimer = null;
        this.sessionId = 0;
        this.cachedPtVoice = null;

        this._initVoices();
    }

    _initVoices() {
        if (!('speechSynthesis' in window)) return;

        const pickVoice = () => {
            const voices = window.speechSynthesis.getVoices();
            if (!voices || voices.length === 0) return;
            this.cachedPtVoice =
                voices.find(v => v.lang && v.lang.toLowerCase().includes('pt-br')) ||
                voices.find(v => v.lang && v.lang.toLowerCase().startsWith('pt')) ||
                null;
        };

        pickVoice();
        if (typeof window.speechSynthesis.addEventListener === 'function') {
            window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
        } else {
            window.speechSynthesis.onvoiceschanged = pickVoice;
        }
    }

    clear() {
        this.sessionId++;
        this.queue.length = 0;
        this.isSpeaking = false;
        if (this.safetyTimer) {
            clearTimeout(this.safetyTimer);
            this.safetyTimer = null;
        }
        if ('speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
            } catch {
                // Ignora falhas de cancelamento do navegador
            }
        }
    }

    enqueue(text, onDone) {
        this.queue.push({ text, onDone, sessionId: this.sessionId });
        this._processQueue();
    }

    _processQueue() {
        if (this.isSpeaking || this.queue.length === 0) return;
        const item = this.queue.shift();
        if (item.sessionId !== this.sessionId) {
            this._processQueue();
            return;
        }
        this.isSpeaking = true;

        const finish = () => {
            if (this.safetyTimer) {
                clearTimeout(this.safetyTimer);
                this.safetyTimer = null;
            }
            if (!this.isSpeaking) return;
            this.isSpeaking = false;
            if (item.sessionId === this.sessionId && typeof item.onDone === 'function') {
                try {
                    item.onDone();
                } catch (err) {
                    console.error('[SpeechService] Callback error:', err);
                }
            }
            setTimeout(() => this._processQueue(), 180);
        };

        const words = item.text.trim().split(/\s+/).length;
        const fallbackMs = Math.max(2400, Math.min(11000, words * 390 + 900));

        if (!store.voiceEnabled || !('speechSynthesis' in window)) {
            this.safetyTimer = setTimeout(finish, Math.min(fallbackMs, 3800));
            return;
        }

        try {
            const utter = new SpeechSynthesisUtterance(item.text);
            utter.lang = 'pt-BR';
            utter.rate = 1.05;
            utter.pitch = 1.02;
            if (this.cachedPtVoice) {
                utter.voice = this.cachedPtVoice;
            }

            utter.onend = finish;
            utter.onerror = finish;
            this.safetyTimer = setTimeout(finish, fallbackMs + 3500);
            window.speechSynthesis.speak(utter);
        } catch {
            this.safetyTimer = setTimeout(finish, 2800);
        }
    }
}
