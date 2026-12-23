<div align="center">

<img src="docs/logo.png" width="128" alt="Beatfall logo">

# Beatfall

**The beat falls like rain.**<br>
A block of glass with water inside that lives on your Windows desktop, shows what's playing and rains to the rhythm. Works with Spotify, your browser and your own files.

[**Download for Windows**](https://github.com/agustintortir/beatfall/releases/latest) · [Leer en español](README.es.md) · [Security](SECURITY.md)

<img src="docs/demo.webp" width="840" alt="Beatfall changing colour with each song, with synced lyrics and rain on the beat">

[Watch it with sound](https://github.com/agustintortir/beatfall/releases/latest/download/demo.mp4)

</div>

## What it does

- **Rain on the beat.** Every kick drops into real simulated water: waves, refraction and all.
- **Takes the colours of the cover.** Glass, water and light change with each song.
- **Synced lyrics**, line by line.
- **Controls whatever is playing on Windows**: Spotify, YouTube in the browser and other players that show up in the system media controls.
- **Plays your files** too: MP3, FLAC, M4A, AAC, OGG, Opus, WAV and WebM.
- **Your queue, likes and playlists**, if you connect Spotify (optional).

| | |
|---|---|
| ![Queue](docs/queue.webp) | ![Lyrics](docs/lyrics.webp) |
| ![History](docs/history.webp) | ![Another cover, other colours](docs/waves.webp) |

<sub>The songs, artists, covers and lyrics shown here are made up for the demo.</sub>

## Install

You need 64-bit Windows 10 or 11.

1. Download `Beatfall-Setup-x.y.z.exe` from the [latest release](https://github.com/agustintortir/beatfall/releases/latest).
2. Open it. It installs for your user only and doesn't ask for administrator rights.
3. Play something. That's it: **no account, no sign-in.**

> **"Windows protected your PC"?** Beatfall isn't code-signed (certificates are expensive for a free project), so Windows warns about it. Choose **More info → Run anyway**. If you'd rather check the file first, see [how to verify your download](SECURITY.md#verify-your-download).

The interface is currently in Spanish only.

## Connect Spotify (optional)

| Without connecting | Connected |
|---|---|
| Song, artist and cover | What plays next, and jumping to it |
| Play, pause, skip, seek | Like songs |
| Shuffle and repeat | Add to playlists |
| Rain, lyrics, local history | Replay songs, and history from your other devices |

Spotify only lets small apps like this one sign in [up to five approved people](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security), so there can't be a single button for everyone. Instead, you use your own free access key. You need Spotify Premium, and it takes about two minutes:

1. In Beatfall, open **Próximos** and choose **Crear tu acceso en Spotify**. It opens Spotify's developer page and copies the address you'll need.
2. Create an app with any name and description. Paste the address (`http://127.0.0.1:8912/callback`) in **Redirect URIs**, tick **Web API** and save.
3. Copy the **Client ID** and, back in Beatfall, choose **Pegar el Client ID**. Accept in the browser and you're done.

Never share the *Client secret*. Beatfall doesn't use it and will never ask for it.

## Shortcuts

| Key | Action | Key | Action |
|---|---|---|---|
| `Space` | Play / pause | `N` / `P` | Next / previous |
| `←` / `→` | Seek 5 s | `↑` / `↓` | Rain intensity, or volume for files |
| `Y` | Lyrics | `T` | Keep on top |
| `S` | Switch system / files | `O` | Choose music folder |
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
