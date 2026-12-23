# Security

[Español](#español)

## Report a problem

Please don't open a public issue. Use [**Report a vulnerability**](https://github.com/agustintortir/beatfall/security/advisories/new) so it stays private until there's a fix. Only the latest version gets fixes.

## Verify your download

Installers are built by GitHub Actions from the code in this repository, not on anyone's computer. With the [GitHub CLI](https://cli.github.com) you can confirm that yours is one of them:

```sh
gh attestation verify Beatfall-Setup-1.0.0.exe --repo agustintortir/beatfall
```

Or compare its SHA-256 with `SHA256SUMS.txt` from the same release:

```powershell
Get-FileHash .\Beatfall-Setup-1.0.0.exe
```

The installer isn't code-signed, so Windows SmartScreen shows a warning.

## Your Spotify account

- Beatfall never sees your password. You sign in on Spotify's own page, in your browser.
- It uses OAuth with PKCE, so there is no client secret in the app or in this repository.
- The access token is stored in `%APPDATA%\Beatfall\spotify.bin`, encrypted with your Windows user. If Windows can't encrypt it, it isn't saved. It never reaches the interface, only the main process.
- It asks for permission to see and control playback, see recent songs, read and change your liked songs, and read and change playlists. It can't see your email or payment details.
- To disconnect, open **Anteriores → Desconectar**. You can also remove access from [your Spotify account](https://www.spotify.com/account/apps/).

## What runs on your PC

- **Interface:** sandboxed, isolated from Node.js and with a content policy that blocks any external page or script.
- **`BeatfallListener.exe`:** reads the sound output to follow the beat. It has no access to the microphone or the network, and saves nothing. Source: [`native/listener.cs`](native/listener.cs).
- **`media-session.ps1`:** asks Windows what is playing and sends play, pause and skip. Source: [`app/media-session.ps1`](app/media-session.ps1).
- **Settings, history and saved lyrics** stay in `%APPDATA%\Beatfall`. Uninstalling keeps them; delete that folder to remove everything.

---

# Español

## Avisar de un problema

No abras un issue público. Usá [**Report a vulnerability**](https://github.com/agustintortir/beatfall/security/advisories/new) para que quede en privado hasta que haya un arreglo. Solo se corrige la última versión.

## Verificar la descarga

Los instaladores los arma GitHub Actions con el código de este repositorio, no la computadora de una persona. Con la [CLI de GitHub](https://cli.github.com) podés confirmar que el tuyo es uno de ellos:

```sh
gh attestation verify Beatfall-Setup-1.0.0.exe --repo agustintortir/beatfall
```

O comparar su SHA-256 con el `SHA256SUMS.txt` de la misma versión:

```powershell
Get-FileHash .\Beatfall-Setup-1.0.0.exe
```

El instalador no está firmado, por eso Windows SmartScreen muestra un aviso.

## Tu cuenta de Spotify

- Beatfall nunca ve tu contraseña. Iniciás sesión en la página de Spotify, en tu navegador.
- Usa OAuth con PKCE: no hay ninguna clave secreta en la app ni en este repositorio.
- El permiso se guarda en `%APPDATA%\Beatfall\spotify.bin`, cifrado con tu usuario de Windows. Si Windows no puede cifrarlo, no se guarda. Nunca llega a la interfaz, solo al proceso principal.
- Pide permiso para ver y controlar la reproducción, ver los temas recientes, leer y cambiar tus me gusta, y leer y cambiar playlists. No puede ver tu mail ni tus datos de pago.
- Para desconectarla, tocá **Anteriores → Desconectar**. También podés quitar el acceso desde [tu cuenta de Spotify](https://www.spotify.com/account/apps/).

## Qué corre en tu PC

- **La interfaz:** en un entorno aislado, sin acceso a Node.js y con una política que bloquea páginas o scripts externos.
- **`BeatfallListener.exe`:** lee la salida de sonido para seguir el ritmo. No usa el micrófono ni la red, y no guarda nada. Código: [`native/listener.cs`](native/listener.cs).
- **`media-session.ps1`:** le pregunta a Windows qué está sonando y manda reproducir, pausar y cambiar. Código: [`app/media-session.ps1`](app/media-session.ps1).
- **La configuración, el historial y las letras guardadas** quedan en `%APPDATA%\Beatfall`. Al desinstalar se conservan; borrá esa carpeta para eliminar todo.
