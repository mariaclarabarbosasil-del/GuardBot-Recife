# GuardBot Recife 3D — Gêmeo Digital, Drones LiDAR & Visão IA
Equipe Idealizadora: Ana Vitória Siqueira, Adrianny Mendes, Fernanda Alves, Isabella Sousa, Keyla Santos e Maria Clara Barbosa.

Simulação 3D interativa da cidade do Recife em **Three.js r186** com **Posto ACS/USF + Heliponto**, **Drones LiDAR autônomos**, **Ecobarco solar no Rio Capibaribe com capivaras 3D**, **Gêmeo Digital climático ao vivo (Open-Meteo + maré + bueiros alagáveis)** e **Câmera POV em 1ª pessoa com Visão Computacional (YOLO / Térmica)**.

## ✨ Recursos Principais

- **🚁 Enxame Aéreo LiDAR & Ecobarco Capibaribe**:
  - Heliponto iluminado no teto do Posto USF com 2 quadricópteros (`Águia-01` e `Águia-02`) equipados com shader GLSL volumétrico de varredura LiDAR.
  - Catamarã solar **EcoBarco Capibaribe** recolhendo plásticos flutuantes na maré do rio enquanto capivaras 3D celebram na margem limpa.
- **🌦️ Gêmeo Digital de Recife (Clima, Noite, Maré & Alagamentos)**:
  - Botão **📡 Recife Ao Vivo** sincroniza temperatura, chuva, horário (dia/noite) e tábua de marés aproximada de Recife via Open-Meteo.
  - Ciclo **☀️ Dia / 🌙 Noite** com céu estrelado, janelas iluminadas, postes com iluminação física em candela e subida de maré do Capibaribe.
  - **Bueiros Alagáveis**: Chuvas fortes entopem bueiros na Av. Principal criando poças de alagamento expansíveis — clique no bueiro 3D ou em **🌊 Bueiros** para despachar um robô de emergência.
- **👁️ Câmera POV "Exterminador Sanitário" (Visão Computacional)**:
  - Visão em 1ª pessoa pelos olhos dos 4 robôs terrestres ou pelo gimbal dos 2 drones LiDAR.
  - Alternância entre filtro **💠 Cyber IA** e **🔥 Térmico Infravermelho**, com projeção 3D→2D de *bounding boxes* estilo YOLO (`FOCO AEDES`, `PNEU/ENTULHO`, `BUEIRO ALAGADO`, `MORADOR`, `ECOPONTO`) e distância em metros.

---

## 🚀 Como Executar

1. **Opção 1 — 1 Clique no Windows (`iniciar.bat`)**:
   - Dê dois cliques em `iniciar.bat` (usa o `jwebserver` nativo do JDK na porta `8080` e abre `http://127.0.0.1:8080`).
2. **Opção 2 — VS Code / Live Server**:
   - Clique com o botão direito em `index.html` e selecione **Open with Live Server**.

---

## 🏗️ Arquitetura Modular

```text
guardbot/
├── index.html                        # HTML5 semântico + Import Map (Three.js r186) + HUD POV
├── iniciar.bat                       # Inicializador rápido do servidor HTTP local
├── styles/
│   └── main.css                      # Glassmorphism, filtros POV Cyber/Térmico e caixas YOLO
└── src/
    ├── main.js                       # Orquestração central e loop principal
    ├── config/
    │   ├── constants.js              # Configurações de cena, câmera, drones, bueiros e Recife
    │   └── stationsData.js           # Dados imutáveis das residências, moradores e frota
    ├── state/
    │   └── store.js                  # Estado centralizado da simulação e métricas
    ├── core/
    │   ├── Engine.js                 # WebGLRenderer (r186), PCFShadowMap, ACESFilmic e Timer
    │   ├── CameraController.js       # Câmera orbital, Follow, Rio e POV 1ª pessoa (Robô/Drone)
    │   └── InteractionManager.js     # Raycasting otimizado (casas, robôs, bueiros e drones)
    ├── services/
    │   ├── SpeechService.js          # Síntese de voz pt-BR sequencial com cache de vozes
    │   └── WeatherService.js         # Clima real ao vivo de Recife (Open-Meteo) + maré lunar
    ├── utils/
    │   ├── math.js                   # Projeção 3D→2D e ângulos sem alocação por frame
    │   ├── textures.js               # CanvasTextures PBR com SRGBColorSpace e anisotropia
    │   └── dispose.js                # Congelamento de matrizes estáticas e descarte de GPU
    ├── world/
    │   ├── SharedAssets.js           # Geometrias e materiais compartilhados
    │   ├── SkyAndWeather.js          # Céus Dia/Chuva/Noite, estrelas, maré e alagamentos
    │   ├── CityBuilder.js            # Avenidas, bueiros interativos, postes, ponte e skyline
    │   ├── VegetationBuilder.js      # Coqueiros no vento, árvores urbanas e anti-oclusão
    │   ├── FacilitiesBuilder.js      # Posto USF + Heliponto e Ecoponto
    │   ├── HousesBuilder.js          # Casas, vasos, mosquitos, pilhas de entulho e moradores
    │   └── CapibaribeEcosystem.js    # Ecobarco catamarã autônomo e capivaras 3D na margem
    ├── entities/
    │   ├── RobotManager.js           # Frota de 4 robôs, desobstrução de bueiros e mutirão
    │   └── DroneManager.js           # Drones LiDAR com shader GLSL volumétrico
    └── ui/
        ├── UIManager.js              # HUD, menus, chat seguro e balões 3D acelerados por GPU
        └── PovHudOverlay.js          # Overlay tático POV com telemetria e bounding boxes YOLO
```
