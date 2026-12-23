<div align="center">

<img src="docs/logo.png" width="128" alt="Logo de Beatfall">

# Beatfall

**El ritmo cae como lluvia.**<br>
Tu Spotify, adentro de un bloque de vidrio con agua. Toma los colores de cada tapa, sigue la letra y llueve al ritmo, en tu escritorio de Windows.

[**Descargar para Windows**](https://github.com/agustintortir/beatfall/releases/latest) · [Read in English](README.md) · [Seguridad](SECURITY.md#español)

<img src="docs/demo.webp" width="840" alt="Beatfall conectada a Spotify: próximos temas, me gusta, playlists, historial y letras mientras el agua cambia de color con cada tema">

[Verlo en máxima calidad](https://github.com/agustintortir/beatfall/releases/latest/download/demo.mp4)

</div>

## Qué hace

| | |
|---|---|
| **Lo que sigue.** Mirá tu cola y tocá cualquier tema para saltar a él.<br><br>![Próximos temas](docs/queue.webp) | **Letras sincronizadas.** Línea por línea, mientras se cantan.<br><br>![Letras](docs/lyrics.webp) |
| **Tus playlists.** Dale me gusta o agregá el tema a una playlist sin salir de Beatfall.<br><br>![Playlists](docs/playlists.webp) | **Lo que ya sonó.** Volvé a poner cualquier tema, incluso uno que escuchaste en el celular.<br><br>![Historial](docs/history.webp) |

- **Llueve al ritmo.** Cada golpe cae en agua simulada de verdad, con olas y refracción. Vos elegís cuánto llueve.
- **Cada tapa cambia todo.** El vidrio, el agua y la luz toman los colores del disco.
- **Control completo.** Reproducir, pausar, cambiar, avanzar, aleatorio y repetir. Y con **Renovar**, otro orden para los próximos temas.
- **Siempre a mano.** Fijala por encima de todo y dale el tamaño que quieras.
- **También tus archivos.** MP3, FLAC, M4A, OGG, WAV y más.

<sub>Grabado con una cuenta real de Spotify Premium. Por privacidad, las playlists son de ejemplo y el historial muestra solo los temas de la demo. Va sin sonido porque la música es de sus artistas. Las tapas son de sus dueños.</sub>

## Instalación

Necesitás Windows 10 u 11 de 64 bits.

1. Descargá `Beatfall-Setup-x.y.z.exe` de la [última versión](https://github.com/agustintortir/beatfall/releases/latest).
2. Abrilo. Se instala solo para tu usuario y no pide permisos de administrador.
3. Abrí Spotify en tu PC y poné música. El tema, los controles, la letra y la lluvia funcionan enseguida.
4. [Conectá tu cuenta](#conectá-tu-spotify) para tener la cola, los me gusta, las playlists y el historial.

> **¿«Windows protegió su PC»?** Beatfall no está firmada (los certificados son caros para un proyecto gratuito) y por eso Windows avisa. Tocá **Más información → Ejecutar de todas formas**. Si preferís revisar el archivo antes, mirá [cómo verificar la descarga](SECURITY.md#verificar-la-descarga).

## Conectá tu Spotify

Necesitás Spotify Premium. Lleva unos dos minutos y se hace una sola vez:

1. En Beatfall, abrí **Próximos** y tocá **Crear tu acceso en Spotify**. Se abre la página para desarrolladores de Spotify y queda copiada la dirección que vas a necesitar.
2. Creá una app con el nombre y la descripción que quieras. Pegá la dirección (`http://127.0.0.1:8912/callback`) en **Redirect URIs**, marcá **Web API** y guardá.
3. Copiá el **Client ID** y, de vuelta en Beatfall, tocá **Pegar el Client ID**. Aceptá en el navegador y listo.

<details>
<summary>¿Por qué no hay un botón de «Iniciar sesión» y ya?</summary>

Spotify permite que en apps chicas como esta inicien sesión [hasta cinco personas autorizadas](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security). Con tu propio acceso no hay límite, ni lista de espera, ni nadie en el medio: solo vos y Spotify.

</details>

Nunca compartas el *Client secret*. Beatfall no lo usa y nunca te lo va a pedir.

## Atajos

| Tecla | Acción | Tecla | Acción |
|---|---|---|---|
| `Espacio` | Reproducir / pausar | `N` / `P` | Siguiente / anterior |
| `←` / `→` | Mover 5 s | `↑` / `↓` | Intensidad de la lluvia, o volumen en archivos |
| `Y` | Letras | `T` | Fijar arriba de todo |
| `S` | Cambiar entre Spotify y archivos | `O` | Elegir carpeta de música |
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
