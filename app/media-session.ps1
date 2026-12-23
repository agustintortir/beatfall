# Lee la sesion multimedia de Windows (Spotify, navegador...) y emite una linea JSON por cambio.
# Recibe por stdin: play | next | prev | seek <segundos> | shuffle 0/1 | repeat None/List/Track. Termina cuando se cierra stdin.
param([string]$Own = '')
$ErrorActionPreference = 'Stop'
$out = New-Object System.IO.StreamWriter([Console]::OpenStandardOutput(), (New-Object System.Text.UTF8Encoding($false)))
$out.AutoFlush = $true
$ownIds = $Own.Split('|')
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) {
  $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $t.Wait(2500)) { throw 'timeout' }
  $t.Result
}
$MgrT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$PropT = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$StrT = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asRead = [System.IO.WindowsRuntimeStreamExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsStreamForRead' -and $_.GetParameters().Count -eq 1 } | Select-Object -First 1
$RepT = [Windows.Media.MediaPlaybackAutoRepeatMode, Windows.Media, ContentType = WindowsRuntime]
$mgr = Await ($MgrT::RequestAsync()) $MgrT

function Pick {
  $best = $null; $score = -1
  foreach ($s in $mgr.GetSessions()) {
    $id = $s.SourceAppUserModelId
    if ($ownIds -contains $id) { continue }
    $n = 0; $plays = "$($s.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing'; $isSpot = $id -match 'spotify'
    if (-not $isSpot -and -not $plays -and $id -ne $script:lastId) { continue }   # nada de videos pausados en otra app
    if ($plays) { $n += 4 }
    if ($isSpot) { $n += 10 }                    # Spotify manda siempre que este abierto
    if ($id -eq $script:lastId) { $n += 1 }   # si se pausa, no saltar a otra app
    if ($n -gt $score) { $score = $n; $best = $s }
  }
  if ($best) { $script:lastId = $best.SourceAppUserModelId }
  $best
}
function Thumb($props) {
  if ($null -eq $props.Thumbnail) { return '' }
  $st = Await ($props.Thumbnail.OpenReadAsync()) $StrT
  $src = $asRead.Invoke($null, @($st)); $ms = New-Object System.IO.MemoryStream   # por reflexion: PS 5.1 no proyecta este tipo
  $src.CopyTo($ms); $src.Dispose(); $b = $ms.ToArray()
  if ($b.Length -eq 0 -or $b.Length -gt 8MB) { return '' }
  [Convert]::ToBase64String($b)
}

$lastId = ''; $last = ''; $lastKey = ''; $lastThumb = ''; $changed = [DateTime]::MinValue; $tries = 0
$in = New-Object System.IO.StreamReader([Console]::OpenStandardInput())
$line = $in.ReadLineAsync(); $tick = 0; $ses = $null
while ($true) {
  if ($line.Wait(120)) {
    $cmd = $line.Result
    if ($null -eq $cmd) { break }
    try {
      if ($ses) {
        if ($cmd -eq 'play') { [void]$ses.TryTogglePlayPauseAsync() }
        elseif ($cmd -eq 'next') { [void]$ses.TrySkipNextAsync() }
        elseif ($cmd -eq 'prev') { [void]$ses.TrySkipPreviousAsync() }
        elseif ($cmd -match '^shuffle ([01])$') { [void]$ses.TryChangeShuffleActiveAsync($Matches[1] -eq '1') }
        elseif ($cmd -match '^repeat (None|List|Track)$') { [void]$ses.TryChangeAutoRepeatModeAsync([Enum]::Parse($RepT, $Matches[1])) }
        elseif ($cmd -match '^seek ([\d.]+)$') { [void]$ses.TryChangePlaybackPositionAsync([long]([double]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture) * 1e7)) }
      }
    } catch {}
    $line = $in.ReadLineAsync(); $tick = 3
  }
  if (($tick++ % 5) -ne 0) { continue }
  try {
    $ses = Pick
    if (-not $ses) {
      if ($last -ne 'none') { $out.WriteLine('{"none":true}'); $last = 'none'; $lastKey = ''; $lastThumb = '' }
      continue
    }
    $p = Await ($ses.TryGetMediaPropertiesAsync()) $PropT
    $tl = $ses.GetTimelineProperties(); $pi = $ses.GetPlaybackInfo()
    $o = [ordered]@{
      app = "$($ses.SourceAppUserModelId)"; title = "$($p.Title)"; artist = "$($p.Artist)"; album = "$($p.AlbumTitle)"
      playing = ("$($pi.PlaybackStatus)" -eq 'Playing')
      shuffle = $(if ($null -eq $pi.IsShuffleActive) { $null } else { [bool]$pi.IsShuffleActive }); repeat = $(if ($null -eq $pi.AutoRepeatMode) { $null } else { "$($pi.AutoRepeatMode)" })
      dur = [math]::Round(($tl.EndTime - $tl.StartTime).TotalSeconds, 2); pos = [math]::Round(($tl.Position - $tl.StartTime).TotalSeconds, 2)
      at = $tl.LastUpdatedTime.ToUnixTimeMilliseconds()
    }
    $json = ConvertTo-Json $o -Compress
    if ($json -ne $last) { $out.WriteLine($json); $last = $json }
    $key = "$($o.app)|$($o.title)|$($o.artist)"
    if ($key -ne $lastKey) { $lastKey = $key; $changed = [DateTime]::UtcNow; $tries = 0 }
    # La tapa suele llegar un poco despues que el titulo: se reintenta un par de veces.
    $age = ([DateTime]::UtcNow - $changed).TotalSeconds
    if (($tries -eq 0) -or ($tries -eq 1 -and $age -gt 1.2) -or ($tries -eq 2 -and $age -gt 3)) {
      $tries++
      $t = ''; try { $t = Thumb $p } catch { [Console]::Error.WriteLine("thumb: $($_.Exception.Message)") }
      $sig = "$key|$($t.Length)|" + $t.Substring([math]::Max(0, [int]($t.Length / 2) - 40), [math]::Min(80, $t.Length))
      if ($sig -ne $lastThumb -and ($t -or $tries -eq 3)) { $lastThumb = $sig; $out.WriteLine((ConvertTo-Json @{ thumb = $t; key = "$($o.title)|$($o.artist)" } -Compress)) }
    }
  } catch { [Console]::Error.WriteLine($_.Exception.Message) }
}
