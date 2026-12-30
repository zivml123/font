# Navidad sobre Panamá

Corto de 42 s generado por código (Three.js / WebGL2): Santa vuela sobre el Canal, la bahía y el skyline, y aterriza en Ocean Reef Island. La geografía es una interpretación artística, no un modelo a escala.

- **En vivo (con GPU):** `npx http-server santa-panama` y abrir `index.html`.
- **Render a cuadros:** `node render.mjs salida --w 1920 --h 1080 --fps 24` (requiere Playwright).
- **Música original:** `python3 musica.py salida.wav 36.22,36.58,37.23` (tiempos de los fuegos artificiales).

| Técnica | Archivo |
|---|---|
| Geometría procedural (SDF + surface nets, lofts, instancias) | `src/util.js`, `src/sleigh.js`, `src/world.js` |
| Texturas PBR procedurales triplanares | `src/util.js` |
| Dispersión atmosférica Rayleigh/Mie/ozono | `src/sky.js` |
| Olas de Gerstner y reflejo planar | `src/ocean.js` |
| Nubes volumétricas, bloom, motion blur | `src/post.js` |
| Partículas calculadas en el vertex shader | `src/fx.js` |

## «Tilo contra el coco» (60 s)
Corto cómico original. `node render.mjs <salida> --coco` y `python3 musica_coco.py musica.wav`.
Los cuerpos parten de la malla base humana de MakeHuman (CC0, ver `personas/`), con esqueleto de 27 huesos y cinemática inversa.
Camisa, pantalón, falda, capa, toldo y estandartes usan simulación de tela (dinámica basada en posiciones, `src/persona.js`).
Las texturas PBR del pueblo son procedurales y la luz y el humo son volumétricos (raymarching, `src/post.js`).
