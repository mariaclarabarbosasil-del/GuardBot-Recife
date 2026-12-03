import { RECIFE_COORDS } from '../config/constants.js';

const WMO_LABELS = {
    0: 'Céu Limpo',
    1: 'Predom. Limpo',
    2: 'Parcial. Nublado',
    3: 'Nublado',
    45: 'Névoa',
    51: 'Garoa Leve',
    53: 'Garoa Moderada',
    55: 'Garoa Intensa',
    61: 'Chuva Fraca',
    63: 'Chuva Moderada',
    65: 'Chuva Forte APAC',
    80: 'Pancadas de Chuva',
    81: 'Pancadas Fortes',
    82: 'Tempestade Recife',
    95: 'Trovoada'
};

/**
 * Calcula uma estimativa realista da maré semi-diurna do Porto do Recife (ciclo lunar de 12,42h)
 * variando entre 0.3m (baixa-mar) e 2.5m (preamar).
 */
export function estimateRecifeTide(date = new Date()) {
    const hoursEpoch = date.getTime() / 3600000;
    const lunarCycleHours = 12.4206;
    const phase = ((hoursEpoch % lunarCycleHours) / lunarCycleHours) * Math.PI * 2;
    const normalized = 0.5 + 0.5 * Math.sin(phase);
    const meters = Number((0.3 + normalized * 2.2).toFixed(2));
    return { normalized, meters };
}

/**
 * Consulta o clima real ao vivo de Recife (PE) via Open-Meteo (sem chave de API).
 */
export async function fetchRecifeLiveWeather() {
    const { latitude, longitude, timezone } = RECIFE_COORDS;
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,precipitation,rain,weather_code,is_day,wind_speed_10m,cloud_cover` +
        `&timezone=${encodeURIComponent(timezone)}`;

    const tide = estimateRecifeTide();

    try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const cur = data.current || {};

        const code = Number(cur.weather_code ?? 0);
        const precipitation = Number(cur.precipitation ?? cur.rain ?? 0);
        const isRaining = precipitation > 0.1 || code >= 51;
        const isNight = cur.is_day === 0;
        const conditionLabel = WMO_LABELS[code] || (isRaining ? 'Chuva em Recife' : 'Tempo Estável');

        return {
            ok: true,
            temperature: Math.round(Number(cur.temperature_2m ?? 28)),
            windSpeed: Math.round(Number(cur.wind_speed_10m ?? 14)),
            precipitation: Number(precipitation.toFixed(1)),
            cloudCover: Number(cur.cloud_cover ?? 20),
            isRaining,
            isNight,
            conditionLabel,
            tideNormalized: tide.normalized,
            tideMeters: tide.meters,
            updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        };
    } catch (err) {
        console.warn('[WeatherService] Fallback local ativado:', err);
        const hour = new Date().getHours();
        const isNight = hour >= 18 || hour < 5;
        return {
            ok: false,
            temperature: isNight ? 25 : 30,
            windSpeed: 16,
            precipitation: 0,
            cloudCover: 35,
            isRaining: false,
            isNight,
            conditionLabel: isNight ? 'Noite Tropical (Simulado)' : 'Sol com Brisa (Simulado)',
            tideNormalized: tide.normalized,
            tideMeters: tide.meters,
            updatedAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        };
    }
}
