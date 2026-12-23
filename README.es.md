<div align="center">

<img src="docs/logo.png" width="128" alt="Logo de Beatfall">

# Beatfall

**El ritmo cae como lluvia.**<br>
Un bloque de vidrio con agua adentro que vive en tu escritorio de Windows, muestra lo que suena y llueve al ritmo. Funciona con Spotify, con el navegador y con tus archivos.

[**Descargar para Windows**](https://github.com/agustintortir/beatfall/releases/latest) · [Read in English](README.md) · [Seguridad](SECURITY.md#español)

<img src="docs/demo.webp" width="840" alt="Beatfall cambia de color con cada tema, con letras sincronizadas y lluvia al ritmo">

[Verlo con sonido](https://github.com/agustintortir/beatfall/releases/latest/download/demo.mp4)

</div>

## Qué hace

- **Llueve al ritmo.** Cada golpe cae en agua simulada de verdad: con olas, refracción y todo.
- **Toma los colores de la tapa.** El vidrio, el agua y la luz cambian con cada tema.
- **Letras sincronizadas**, línea por línea.
- **Controla lo que suena en Windows**: Spotify, YouTube en el navegador y otros reproductores que aparezcan en los controles multimedia del sistema.
- **También reproduce tus archivos**: MP3, FLAC, M4A, AAC, OGG, Opus, WAV y WebM.
- **Tu cola, tus me gusta y tus playlists**, si conectás Spotify (opcional).

| | |
|---|---|
| ![Próximos temas](docs/queue.webp) | ![Letras](docs/lyrics.webp) |
| ![Historial](docs/history.webp) | ![Otra tapa, otros colores](docs/waves.webp) |

<sub>Los temas, artistas, tapas y letras de las imágenes son inventados para la demo.</sub>

## Instalación

Necesitás Windows 10 u 11 de 64 bits.

1. Descargá `Beatfall-Setup-x.y.z.exe` de la [última versión](https://github.com/agustintortir/beatfall/releases/latest).
2. Abrilo. Se instala solo para tu usuario y no pide permisos de administrador.
3. Poné música. Listo: **sin cuenta y sin iniciar sesión.**

> **¿«Windows protegió su PC»?** Beatfall no está firmada (los certificados son caros para un proyecto gratuito) y por eso Windows avisa. Tocá **Más información → Ejecutar de todas formas**. Si preferís revisar el archivo antes, mirá [cómo verificar la descarga](SECURITY.md#verificar-la-descarga).

## Conectar Spotify (opcional)

| Sin conectar | Con la cuenta conectada |
|---|---|
| Tema, artista y tapa | Lo que sigue, y saltar a un tema |
| Reproducir, pausar, cambiar y avanzar | Me gusta |
| Aleatorio y repetir | Agregar a playlists |
| Lluvia, letras e historial local | Volver a poner un tema e historial de tus otros dispositivos |

Spotify permite que en apps chicas como esta inicien sesión [hasta cinco personas autorizadas](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security), así que no puede haber un único botón para todo el mundo. En cambio, usás tu propio acceso gratuito. Necesitás Spotify Premium y lleva unos dos minutos:

1. En Beatfall, abrí **Próximos** y tocá **Crear tu acceso en Spotify**. Se abre la página para desarrolladores de Spotify y queda copiada la dirección que vas a necesitar.
2. Creá una app con el nombre y la descripción que quieras. Pegá la dirección (`http://127.0.0.1:8912/callback`) en **Redirect URIs**, marcá **Web API** y guardá.
3. Copiá el **Client ID** y, de vuelta en Beatfall, tocá **Pegar el Client ID**. Aceptá en el navegador y listo.

Nunca compartas el *Client secret*. Beatfall no lo usa y nunca te lo va a pedir.

## Atajos

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| `Espacio` | Reproducir / pausar | `N` / `P` | Siguiente / anterior |
| `←` / `→` | Mover 5 s | `↑` / `↓` | Intensidad de la lluvia, o volumen en archivos |
| `Y` | Letras | `T` | Fijar arriba de todo |
| `S` | Cambiar entre sistema y archivos | `O` | Elegir carpeta de música |
| `A` / `R` / `L` | Aleatorio / repetir / me gusta | `Ctrl` `+` / `-` | Cambiar el tamaño |

## Privacidad

No tiene publicidad, estadísticas ni cuentas propias. Beatfall solo se conecta con:

- **LRCLIB** (`lrclib.net`), cuando abrís Lyrics: manda el título, el artista y la duración del tema.
- **Spotify**, solo si la conectás.

Para seguir el ritmo escucha el sonido que *sale* de tu PC, nunca el micrófono. El audio se analiza en memoria: no se guarda ni se envía. Más detalles en [SECURITY.md](SECURITY.md#español).

## Compilarla

Necesitás [Node.js](https://nodejs.org) 20 o posterior en Windows.

```sh
git clone https://github.com/agustintortir/beatfall.git
cd beatfall
npm install
npm start        # abrirla
npm test         # pruebas
npm run dist     # instalador en dist/
```

Las ideas y los errores se reciben en [Issues](https://github.com/agustintortir/beatfall/issues).

## Licencia

[MIT](LICENSE). Los componentes de terceros están en [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Beatfall es un proyecto independiente. No está afiliado a Spotify ni cuenta con su patrocinio o respaldo. Spotify es una marca de Spotify AB.
