<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — Juega. Razona. Descubre.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · **Español** · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

Un laboratorio interactivo para explorar la lógica del cubo y el razonamiento espacial mediante el juego. Comprende cómo caminos distintos llegan al mismo estado resuelto, en vez de limitarte a seguir movimientos.

[Probar en línea](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Inicio rápido

Descarga el archivo HTML único y ábrelo en un navegador Chromium actualizado. Las funciones de aprendizaje y resolución sin conexión que se han probado no requieren instalación ni Internet. La interfaz está en inglés y chino simplificado. Para desarrollo modular, sirve `dist/` con Python 3.

El idioma inicial es el inglés; se conserva la elección si el almacenamiento del navegador está disponible.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## Funciones

Explora las vistas sincronizadas de nueve anillos y del cubo 3D; girar la cámara no cambia el estado del cubo. Regresa a estados anteriores, crea ramas, reproduce movimientos, compara LBL, CFOP y la búsqueda del camino más corto con la misma métrica HTM, y aprende desde el estado actual. El ejemplo incorporado da 124 / 57 / 4 HTM; es un caso verificado, no una garantía general. Introduce colores manualmente o revisa la reconstrucción a partir de dos fotos de esquinas opuestas, procesadas localmente. Importa y exporta casos. Los dispositivos GAN compatibles pueden utilizar Web Bluetooth en fase beta.

![Capturas: laboratorio, guía de teclado, comparación de rutas, aprendizaje.](assets/routes.png)

## Controles

Abre la guía !; cada tecla realiza un cuarto de giro y el apóstrofo indica el giro inverso. Las flechas recorren el historial y las ramas; Page Up / Page Down cambian de capítulo cuando procede; Escape cierra la guía.

| Tecla | Movimiento |
|---|---|
| Q / W | F' / F |
| A / S | S' / S |
| Z / X | B / B' |
| E / R | U' / U |
| D / F | E / E' |
| C / V | D / D' |
| T / Y | R' / R |
| G / H | M / M' |
| B / N | L / L' |

![18 keys · 9 layers](assets/keyboard.png)

## Aprendizaje

Selecciona Learn o inicia una lección desde un estado experimental compatible. Compara el cubo esperado con el actual, practica los movimientos y sigue los puntos de control.

![Cube Logic Lab · Learn](assets/learning.png)

## Arquitectura y límites

El modelo y la interfaz se ejecutan en el navegador; los algoritmos de resolución usan workers. El HTML contiene todos los recursos de ejecución, incluidas las tablas de poda. El HUD distingue resultados de optimalidad demostrada de estimaciones. No se garantiza la optimalidad global para posiciones arbitrarias. La versión modular 0.6.10 superó 38 suites de regresión; el paquete sin conexión tiene pruebas Chromium independientes. El propietario probó el hardware GAN en la versión modular; el archivo único no está certificado por separado con hardware. Web Bluetooth requiere un navegador, un dispositivo y un contexto seguro compatibles. Safari/iOS nativo y el rendimiento en dispositivos modestos no están certificados; se conoce una limitación del foco del teclado en horizontal.

## Desarrollo y compilación

El código modular se encuentra en `dist/`. La guía describe las dependencias fijadas, la generación del archivo único y las pruebas básicas.

[Guía de compilación](docs/BUILD.md)

## Agradecimientos y licencias

Gracias a quienes mantienen y contribuyen a estos proyectos:

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — base del modelo del cubo y la vista de nueve anillos.
- [cubejs](https://github.com/ldez/cubejs) — algoritmo de resolución y tablas de poda.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — adaptadores LBL y CFOP.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — comunicación con cubos inteligentes.

Se conservan los avisos de autoría originales; cada dependencia integrada mantiene su licencia. Consulta los avisos para conocer la procedencia y las condiciones.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
