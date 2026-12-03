import { USF_BAYS } from './constants.js';

/**
 * Metadados imutáveis das estações residenciais de Recife.
 * O estado mutável da simulação fica isolado em `src/state/store.js`.
 */
export const STATION_DEFINITIONS = Object.freeze([
    Object.freeze({
        id: 'casa102',
        number: '102',
        street: 'Av. Principal (Norte)',
        residentName: 'Dona Maria',
        residentGender: 'F',
        housePos: Object.freeze({ x: -6, z: 0.5 }),
        facingZ: 1,
        sidewalkZ: 4.5,
        streetApproachZ: 6.4,
        wallColor: 0xfde68a,
        roofColor: 0xb45309,
        shirtColor: 0xec4899,
        initialState: Object.freeze({ hasDengue: true, needsWater: true, hasTrash: true }),
        botLine: 'Olá Dona Maria! Eliminei o foco do Aedes no pratinho, reguei sua planta na medida certa e recolhi o pneu e as garrafas para levar ao Ecoponto.',
        residentReply: 'Muito obrigada, agente! Vou manter o pratinho sempre seco e o lixo separado para a coleta.'
    }),
    Object.freeze({
        id: 'casa104',
        number: '104',
        street: 'Av. Principal (Norte)',
        residentName: 'Seu João',
        residentGender: 'M',
        housePos: Object.freeze({ x: 4, z: 0.5 }),
        facingZ: 1,
        sidewalkZ: 4.5,
        streetApproachZ: 6.4,
        wallColor: 0xdbeafe,
        roofColor: 0x9a3412,
        shirtColor: 0x2563eb,
        initialState: Object.freeze({ hasDengue: false, needsWater: true, hasTrash: true }),
        botLine: 'Bom dia Seu João! Fiz a rega controlada da sua samambaia e já guardei os entulhos para descartar no Ecoponto.',
        residentReply: 'Excelente trabalho! Esse cuidado evita a dengue aqui na nossa rua do Recife.'
    }),
    Object.freeze({
        id: 'casa201',
        number: '201',
        street: 'Av. Principal (Norte)',
        residentName: 'Ana Clara',
        residentGender: 'F',
        housePos: Object.freeze({ x: 18, z: 0.5 }),
        facingZ: 1,
        sidewalkZ: 4.5,
        streetApproachZ: 6.4,
        wallColor: 0xd1fae5,
        roofColor: 0xb45309,
        shirtColor: 0x10b981,
        initialState: Object.freeze({ hasDengue: true, needsWater: true, hasTrash: false }),
        botLine: 'Oi Ana Clara! Apliquei larvicida biológico Bti na água parada do vaso e deixei a planta hidratada sem excesso.',
        residentReply: 'Obrigada por avisar! Agora sei que não pode sobrar água no prato depois da chuva.'
    }),
    Object.freeze({
        id: 'casa105',
        number: '105',
        street: 'Av. Principal (Sul)',
        residentName: 'Seu Carlos',
        residentGender: 'M',
        housePos: Object.freeze({ x: -6, z: 17.5 }),
        facingZ: -1,
        sidewalkZ: 13.5,
        streetApproachZ: 11.6,
        wallColor: 0xfecdd3,
        roofColor: 0x9a3412,
        shirtColor: 0xf97316,
        initialState: Object.freeze({ hasDengue: true, needsWater: true, hasTrash: true }),
        botLine: 'Olá Seu Carlos! Neutralizei as larvas com Bti, reguei a planta e drenei o pneu velho para levar ao Ecoponto.',
        residentReply: 'Valeu demais, robô agente! A calçada ficou limpinha e segura para os vizinhos.'
    }),
    Object.freeze({
        id: 'casa107',
        number: '107',
        street: 'Av. Principal (Sul)',
        residentName: 'Dona Lúcia',
        residentGender: 'F',
        housePos: Object.freeze({ x: 4, z: 17.5 }),
        facingZ: -1,
        sidewalkZ: 13.5,
        streetApproachZ: 11.6,
        wallColor: 0xe9d5ff,
        roofColor: 0xb45309,
        shirtColor: 0x9333ea,
        initialState: Object.freeze({ hasDengue: false, needsWater: true, hasTrash: false }),
        botLine: 'Boa tarde Dona Lúcia! Sua planta foi regada na dosagem exata e verifiquei que a calçada está livre de focos.',
        residentReply: 'Que maravilha! Eu sempre lavo os recipientes e tampo bem a caixa d’água.'
    }),
    Object.freeze({
        id: 'casa301',
        number: '301',
        street: 'Rua Residencial',
        residentName: 'Marcos',
        residentGender: 'M',
        housePos: Object.freeze({ x: 4, z: -12.2 }),
        facingZ: 1,
        sidewalkZ: -8.3,
        streetApproachZ: -5.5,
        wallColor: 0xfef3c7,
        roofColor: 0x9a3412,
        shirtColor: 0x0d9488,
        initialState: Object.freeze({ hasDengue: true, needsWater: true, hasTrash: true }),
        botLine: 'Fala Marcos! Passei na Rua Residencial para aplicar o larvicida na planta, fazer a rega e levar as garrafas e o pneu ao Ecoponto.',
        residentReply: 'Show de bola! Vou ensinar minha família a separar os recicláveis direitinho.'
    })
]);

export const DECOR_HOUSES = Object.freeze([
    Object.freeze({ x: 18, z: 17.5, facingZ: -1, wallColor: 0xe0f2fe, roofColor: 0xb45309, number: '202' }),
    Object.freeze({ x: -6, z: -12.2, facingZ: 1, wallColor: 0xfce7f3, roofColor: 0x9a3412, number: '204' }),
    Object.freeze({ x: 18, z: -12.2, facingZ: 1, wallColor: 0xecfccb, roofColor: 0xb45309, number: '206' })
]);

export const ROBOT_CONFIGS = Object.freeze([
    Object.freeze({ id: 'alfa', name: 'Alfa-01', accent: 0x38bdf8, bay: USF_BAYS[0], laneOffset: -0.45 }),
    Object.freeze({ id: 'beta', name: 'Beta-02', accent: 0x10b981, bay: USF_BAYS[1], laneOffset: -0.15 }),
    Object.freeze({ id: 'gama', name: 'Gama-03', accent: 0xf59e0b, bay: USF_BAYS[2], laneOffset: 0.15 }),
    Object.freeze({ id: 'delta', name: 'Delta-04', accent: 0xa855f7, bay: USF_BAYS[3], laneOffset: 0.45 })
]);
