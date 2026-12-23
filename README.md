<div align="center">

<img src="docs/logo.png" width="128" alt="Beatfall logo">

# Beatfall

**The beat falls like rain.**<br>
Your Spotify, inside a block of glass with water. It takes the colours of every cover, follows the lyrics and rains to the beat, right on your Windows desktop.

[**Download for Windows**](https://github.com/agustintortir/beatfall/releases/latest) · [Leer en español](README.es.md) · [Security](SECURITY.md)

<img src="docs/demo.webp" width="840" alt="Beatfall connected to Spotify: queue, likes, playlists, history and synced lyrics while the water changes colour with each song">

[Watch it in full quality](https://github.com/agustintortir/beatfall/releases/latest/download/demo.mp4)

</div>

## What it does

| | |
|---|---|
| **Your queue.** See what's next and click any song to jump to it.<br><br>![Queue](docs/queue.webp) | **Synced lyrics.** Line by line, as they're sung.<br><br>![Lyrics](docs/lyrics.webp) |
| **Your playlists.** Like the song or add it to a playlist without leaving Beatfall.<br><br>![Playlists](docs/playlists.webp) | **What you've played.** Bring back any song, even one you heard on your phone.<br><br>![History](docs/history.webp) |

- **Rain on the beat.** Every kick drops into real simulated water, with waves and refraction. You choose how hard it rains.
- **Every cover changes everything.** Glass, water and light take the colours of the album.
- **Full control.** Play, pause, skip, seek, shuffle and repeat, plus a new order for what's next with **Renovar**.
- **Always there.** Pin it on top of everything and make it any size.
- **Your files too.** MP3, FLAC, M4A, OGG, WAV and more.

<sub>Recorded with a real Spotify Premium account. For privacy, the playlists are examples and the history only shows the demo songs. No sound, because the music belongs to its artists. Covers belong to their owners.</sub>

## Install

You need 64-bit Windows 10 or 11.

1. Download `Beatfall-Setup-x.y.z.exe` from the [latest release](https://github.com/agustintortir/beatfall/releases/latest).
2. Open it. It installs for your user only and doesn't ask for administrator rights.
3. Open Spotify on your PC and play something. The song, the controls, the lyrics and the rain work right away.
4. [Connect your account](#connect-your-spotify) to get the queue, likes, playlists and history.

> **"Windows protected your PC"?** Beatfall isn't code-signed (certificates are expensive for a free project), so Windows warns about it. Choose **More info → Run anyway**. If you'd rather check the file first, see [how to verify your download](SECURITY.md#verify-your-download).

The interface is currently in Spanish only.

## Connect your Spotify

You need Spotify Premium. It takes about two minutes, once:

1. In Beatfall, open **Próximos** and choose **Crear tu acceso en Spotify**. It opens Spotify's developer page and copies the address you'll need.
2. Create an app with any name and description. Paste the address (`http://127.0.0.1:8912/callback`) in **Redirect URIs**, tick **Web API** and save.
3. Copy the **Client ID** and, back in Beatfall, choose **Pegar el Client ID**. Accept in the browser and you're done.

<details>
<summary>Why isn't there a simple "Sign in" button?</summary>

Spotify only lets small apps like this one sign in [up to five approved people](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security). With your own access there's no limit, no waiting list and nobody in between: it's just you and Spotify.

</details>

Never share the *Client secret*. Beatfall doesn't use it and will never ask for it.

## Shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| `Space` | Play / pause | `N` / `P` | Next / previous |
| `←` / `→` | Seek 5 s | `↑` / `↓` | Rain intensity, or volume for files |
| `Y` | Lyrics | `T` | Keep on top |
| `S` | Switch Spotify / files | `O` | Choose music folder |
| `A` / `R` / `L` | Shuffle / repeat / like | `Ctrl` `+` / `-` | Resize |

## Privacy

No ads, analytics or accounts of its own. Beatfall connects only to:

- **LRCLIB** (`lrclib.net`), when you open Lyrics: it sends the title, artist and length of the song.
- **Spotify**, only if you connect it.

To follow the beat it listens to the sound coming *out* of your PC, never the microphone. The audio is analysed in memory and isn't saved or sent. More in [SECURITY.md](SECURITY.md).

## Build it yourself

You need [Node.js](https://nodejs.org) 20 or later on Windows.

```sh
git clone https://github.com/agustintortir/beatfall.git
cd beatfall
npm install
npm start        # run it
npm test         # tests
npm run dist     # installer in dist/
```

| Folder | Contents |
|---|---|
| `app/main.mjs` | Window, files and system integration |
| `app/spotify.mjs`, `app/lyrics.mjs` | Spotify and LRCLIB |
| `app/src/` | Interface, water simulation (WebGL 2) and beat detection |
| `native/listener.cs` | Small program that hears the system audio |

Ideas and bug reports are welcome in [Issues](https://github.com/agustintortir/beatfall/issues).

## License

[MIT](LICENSE). Third-party components are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

Beatfall is an independent project. It is not affiliated with, sponsored or endorsed by Spotify. Spotify is a trademark of Spotify AB.
