# GuardBot Recife 3D — Simulação de Agentes Sanitários (USF & Ecoponto)

Simulação 3D interativa da cidade do Recife com **Posto ACS/USF**, **Ecoponto de Coleta Seletiva**, **Ponte do Rio Capibaribe**, clima dinâmico (**Chuva APAC**) e uma frota autônoma de **4 robôs agentes sanitários** no combate ao *Aedes aegypti*.

## 🚀 Como Executar

Como o projeto utiliza **ES Modules nativos** e **Import Maps** (padrão oficial do **Three.js r186**), ele deve ser servido via protocolo HTTP:

1. **Opção 1 — 1 Clique no Windows (`iniciar.bat`)**:
   - Dê dois cliques em `iniciar.bat` (usa o `jwebserver` nativo do JDK instalado na máquina na porta `8080` e abre `http://127.0.0.1:8080`).
2. **Opção 2 — VS Code / Antigravity Live Server**:
   - Clique com o botão direito em `index.html` e selecione **Open with Live Server**.

---

## 🏗️ Arquitetura do Projeto

```text
guardbot/
├── index.html                    # HTML5 semântico + Import Map (Three.js r186)
├── iniciar.bat                   # Inicializador rápido do servidor HTTP local
├── styles/
│   └── main.css                  # Estilos glassmorphism, animações e balões 3D acelerados por GPU
└── src/
    ├── main.js                   # Ponto de entrada e orquestração do ciclo de vida
    ├── config/
    │   ├── constants.js          # Constantes calibradas de cena, câmera, física e clima
    │   └── stationsData.js       # Catálogo imutável (Object.freeze) de casas, moradores e frota
    ├── state/
    │   └── store.js              # Store centralizado do estado mutável e fila de missões
    ├── core/
    │   ├── Engine.js             # WebGLRenderer (r186), PCFShadowMap, ACESFilmic e THREE.Timer
    │   ├── CameraController.js   # Câmera esférica + modo Follow + Pointer Events/Pinch unificados
    │   └── InteractionManager.js # Raycasting otimizado com Layers (clique direto em casas e robôs 3D)
    ├── services/
    │   └── SpeechService.js      # Fila sequencial Web Speech API (pt-BR) com cache reativo de vozes
    ├── utils/
    │   ├── math.js               # Projeção 3D→2D e interpolação angular sem alocação na Heap
    │   ├── textures.js           # Texturas procedurais Canvas 2D com SRGBColorSpace e anisotropia
    │   └── dispose.js            # Congelamento de matrizes estáticas e descarte seguro de GPU
    ├── world/
    │   ├── SharedAssets.js       # Geometrias e materiais compartilhados (redução de memória GPU)
    │   ├── SkyAndWeather.js      # Abóbadas celestes e sistema de partículas da Chuva APAC
    │   ├── CityBuilder.js        # Avenidas, calçadas, bueiros, postes, rio, ponte e edifícios
    │   ├── VegetationBuilder.js  # Coqueiros animados pelo vento, árvores urbanas e anti-oclusão
    │   ├── FacilitiesBuilder.js  # Posto ACS/USF Recife e Ecoponto de Coleta Seletiva
    │   └── HousesBuilder.js      # Residências, vasos, enxames de mosquitos, entulhos e moradores
    ├── entities/
    │   └── RobotManager.js       # Frota de 4 robôs, máquina de estados, anticolisão e animações
    └── ui/
        └── UIManager.js          # HUD, menus suspensos, chat seguro (sem innerHTML) e balões 3D
```

---

## 🎮 Controles e Interações

- **Clique 3D em qualquer Casa/Morador**: Aciona imediatamente um robô disponível para atender a residência.
- **Clique 3D em qualquer Robô**: Alterna a câmera para o modo **🤖 Seguir** naquele agente.
- **Arrastar (Botão Esquerdo / 1 Dedo)**: Rotaciona a câmera orbital pela cidade.
- **Arrastar (Botão Direito / Shift + Arrastar)**: Move o alvo da câmera (Pan).
- **Scroll / Pinça (2 Dedos)**: Aproxima ou afasta o zoom.
- **Tecla `Esc`**: Fecha qualquer painel suspenso aberto.
