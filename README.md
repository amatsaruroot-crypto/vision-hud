# VISION · Interface por Gestos

Esfera holográfica 3D estilo HUD que você controla **só com as mãos**, pela câmera.

Desenvolvido por **Mr. Robot** (Pedro Reis).

## Módulos
Levante de 1 a 5 dedos e **segure por 1 segundo** para trocar:

| Dedos | Módulo |
|---|---|
| ☝ 1 | NÚCLEO: esfera geodésica com anéis HUD |
| ✌ 2 | PLANETA: globo de pontos, rotas e satélites |
| 🤟 3 | DNA: dupla hélice |
| 🖖 4 | REATOR: núcleo de energia em camadas |
| 🖐 5 | GALÁXIA: espiral de 3 braços |

## Gestos
| Gesto | Ação |
|---|---|
| 🤏 Pinça + arrastar | Gira a esfera |
| 🤏🤏 Duas pinças, afastar/aproximar | Zoom |
| Dedos parados no módulo atual | Escaneia (a cena inclina seguindo a mão) |
| ✊ Punho (segurar) → abrir | Carrega energia e solta uma onda de choque |
| 👍 Joinha | Troca a cor do sistema |

Sem câmera: arraste para girar, use a roda do mouse ou dois dedos para o zoom e toque para a explosão.
Teclado: `1`–`5` módulos · `Espaço` explosão · `C` troca a cor · `R` reset.

## Tecnologia
- [Three.js](https://threejs.org) + UnrealBloom (gráficos 3D com brilho)
- [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) (21 pontos por mão, em tempo real)
- WebAudio (efeitos sonoros gerados no código)

Tudo roda no navegador. As imagens da câmera **não saem do aparelho**.

## Rodar localmente
A câmera exige HTTPS ou `localhost`:
```bash
npx serve .
# ou
python3 -m http.server 8080
```
Abra `http://localhost:8080`.

---
© Mr. Robot
