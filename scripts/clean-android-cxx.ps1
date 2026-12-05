# Limpa so o cache nativo CMake/Ninja (.cxx).
# Nao apaga keystore, local.properties, nem a pasta android/.

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$safeTemp = "C:\Temp"
New-Item -ItemType Directory -Force -Path $safeTemp | Out-Null
$env:TEMP = $safeTemp
$env:TMP = $safeTemp

function Remove-Tree($path) {
  if (-not (Test-Path -LiteralPath $path)) { return }
  $empty = Join-Path $env:TEMP ("empty-cxx-" + [guid]::NewGuid().ToString("N"))
  New-Item -ItemType Directory -Force -Path $empty | Out-Null
  cmd.exe /c "robocopy `"$empty`" `"$path`" /MIR /R:0 /W:0 /NFL /NDL /NJH /NJS >NUL"
  cmd.exe /c "rmdir /s /q `"$path`""
  cmd.exe /c "rmdir /s /q `"$empty`""
  if (Test-Path -LiteralPath $path) {
    Remove-Item -LiteralPath "\\?\$path" -Recurse -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "Limpando caches .cxx (CMake/Ninja)..."
Get-ChildItem -Path $root -Recurse -Directory -Force -Filter ".cxx" -ErrorAction SilentlyContinue |
  ForEach-Object {
    Write-Host "  $($_.FullName)"
    Remove-Tree $_.FullName
  }

$gradleDir = Join-Path $root "android\.gradle"
if (Test-Path -LiteralPath $gradleDir) {
  Write-Host "Limpando android/.gradle"
  Remove-Item -LiteralPath $gradleDir -Recurse -Force
}

Write-Host "Pronto. Keystore e android/app/build.gradle nao foram alterados."
