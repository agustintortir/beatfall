# Compiles native/listener.cs with the C# compiler that ships with Windows (.NET Framework 4).
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot; $out = Join-Path $root 'app\bin'
$csc = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { throw '.NET Framework 4 compiler not found.' }
New-Item -ItemType Directory -Force $out | Out-Null
& $csc /nologo /target:exe /platform:x64 /optimize+ /codepage:65001 "/out:$out\BeatfallListener.exe" "$root\native\listener.cs"
if ($LASTEXITCODE) { throw 'The listener did not compile.' }
