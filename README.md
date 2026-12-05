# VISION 4.0 — GOD MODE
### Ultimate Futuristic Interactive Operating System · CREATED BY MR. ROBOT

Sistema operacional futurista em 3D que roda no navegador, controlado pelas **duas mãos** (câmera), pela **voz** (pt-BR), pelo mouse, pelo toque e pelo teclado.

**Site:** https://vision-mrrobot.netlify.app

---

## O que tem dentro

| Categoria | Módulos |
|---|---|
| **CORE** | Núcleo, Planeta, DNA, Reator e Galáxia (os 5 módulos originais, preservados) |
| **INTELLIGENCE** | Vision AI (chat, comandos, tarefas, memória, voz), AI Lab (rede neural treinando ao vivo), Voice Center |
| **ROBOTS** | Robot Universe (12 robôs 3D originais), Robot Lab (ficha, cores, animações, apresentação 360°, comparação), Robotics Lab (programação visual por blocos) |
| **UNIVERSE** | Space Command (Sol, 8 planetas clicáveis com dados da NASA, luas, cinturão, estação, foguete e rota Terra→Marte), Galaxy Explorer (buraco negro, nebulosas, galáxias), Matrix (chuva de código, túnel, portais com transição) |
| **SCIENCE** | Bio Lab (célula, DNA, anatomia), Chem Lab (8 moléculas em cores CPK), Physics Lab, Quantum Lab (dupla fenda), Digital Lab (portas lógicas, somadores, contador binário) |
| **HOLOGRAMS** | Hologram Studio (24 modelos em 16 categorias, com camadas, peças, vista explodida e importação de .glb), Avatar Studio, Garage (6 veículos com portas, motor e pintura) |
| **SIMULATION** | Simulator Center (12 simuladores com física real), Engineering Lab, Cyber City (trânsito, metrô, drones, aeroporto, energia, dia/noite, chuva) |
| **CONTROL** | Security Center (demonstração com dados simulados), System Monitor (métricas reais), Configurações, Projetos, Calibração das mãos, Calendário, Clima real (Open-Meteo) |

**Interface:** inicialização cinematográfica, menu lateral por categorias, janelas múltiplas (mover, redimensionar, minimizar, maximizar), barra de tarefas, notificações e 5 modos: Desktop HUD, Holographic, Command Center (tela cheia), Minimal e Cinematic.

## Gestos (duas mãos)
- 🤏 **Pinça sobre botão** = clicar · **pinça na barra da janela** = mover · **no canto** = redimensionar · **num controle deslizante** = ajustar
- 🤏 **Pinça no 3D + arrastar** = girar o objeto
- 🤏🤏 **Duas pinças** = zoom (profundidade) e rotação
- ☝✌🤟🖖🖐 **1 a 5 dedos, segurando** = trocar módulo do CORE
- ✊ **Punho** = carregar energia, abrir a mão = onda de choque
- 👍 **Joinha** = trocar cor · 🖐🖐 **duas mãos abertas** = abrir o menu (os três são configuráveis)
- 🖐 **Mão aberta** = robôs e avatar olham para a sua mão; a cena inclina
- Calibração da pinça, indicador de confiança, zona de interação e histerese contra comandos acidentais

## Voz
Ative pelo 🎙 (ou tecla **V**) e fale começando com "VISION":
"VISION, abrir laboratório", "VISION, ativar robôs", "VISION, mostrar galáxia", "VISION, abrir cidade",
"VISION, voltar ao início", "VISION, ativar modo holográfico", "VISION, mudar a cor para verde", "VISION, explique isso".
Comandos personalizados no Voice Center (`frase = comando`). Requer Chrome ou Edge.

## Teclado
`M` menu · `A` Vision AI · `V` voz · `1–5` módulos · `Espaço` energia · `C` cor · `R` centralizar · `H` painéis · `F` tela cheia · `Esc` fechar

## O que é real e o que é demonstração
- **Real:** rastreamento das mãos (MediaPipe, no aparelho), física dos simuladores, rede neural do AI Lab, clima (Open-Meteo), métricas do System Monitor, dados dos planetas (NASA), voz (Web Speech API), projetos salvos no navegador.
- **Demonstração:** o Security Center usa dados **simulados** e não acessa nenhum dispositivo. Os dados da Cyber City e as fichas dos robôs são fictícios.
- **Vision AI:** sem chave configurada, funciona em **modo demonstração** (comandos do sistema funcionam, perguntas abertas não). Para ligar a IA real, veja abaixo.
- **Multiplayer:** não implementado; precisa de um servidor de tempo real.

## Ligar a IA real (backend seguro)
A chave **nunca** vai para o navegador. A função `netlify/functions/vision-ai.mjs` roda no servidor da Netlify.
1. Conecte este repositório ao projeto no Netlify (deploy pelo Git, para as funções serem publicadas).
2. Em *Project configuration → Environment variables*, crie `ANTHROPIC_API_KEY` com a sua chave.
3. Opcional: `VISION_AI_MODEL` (padrão `claude-sonnet-5-5`).
4. Faça um novo deploy. O Vision AI mostra **IA REAL CONECTADA**.

## Tecnologia
Three.js r160 (WebGL, bloom, OrbitControls, CSS2DRenderer, GLTFLoader) · MediaPipe Hand Landmarker · Web Audio · Web Speech · Open-Meteo · localStorage · Netlify Functions.
Sem build: módulos ES carregados direto no navegador.

```
index.html   vision.css   main.js (orquestrador: boot, cenas, gestos, modos)
ctx.js (renderer, cores, materiais, áudio)   wm.js (janelas, notificações)
core.js  robots.js  space.js  city.js  matrix.js  holo.js (cenas 3D)
sims.js  physics.js  apps.js  ai.js  intents.js (apps e lógica)
tests/   netlify/functions/vision-ai.mjs
```

## Testes
```bash
node --test tests/*.test.mjs
```
Cobrem o interpretador de comandos (texto e voz) e as funções físicas (Ohm, cinemática inversa, projéteis, órbitas, colisões, dupla fenda, portas lógicas e o treino da rede neural).

## Rodar localmente
A câmera exige HTTPS ou `localhost`: `npx serve .` ou `python3 -m http.server 8080` e abra `http://localhost:8080`.

---
© Mr. Robot · VISION 4.0 — GOD MODE
