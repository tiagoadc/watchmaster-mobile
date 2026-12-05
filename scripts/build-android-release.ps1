# Build APK release local (Windows)
# NAO roda expo prebuild — preserva android/, keystore e local.properties.

$ErrorActionPreference = "Stop"

$root = (Resolve-Path (Split-Path -Parent $PSScriptRoot)).Path.TrimEnd('\')
$androidDir = Join-Path $root "android"
$localProps = Join-Path $androidDir "local.properties"

# O usuario "TIAGO & JAQUE" quebra o cmd do CMake/Ninja (o & vira operador).
$safeTemp = "C:\Temp"
New-Item -ItemType Directory -Force -Path $safeTemp | Out-Null
$env:TEMP = $safeTemp
$env:TMP = $safeTemp
$env:TMPDIR = $safeTemp

$sdkCandidates = @(
  "C:\android\sdk",
  "C:\Users\TIAGO\AppData\Local\Android\Sdk",
  (Join-Path $env:LOCALAPPDATA "Android\Sdk")
)
$sdkPath = $sdkCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $sdkPath) {
  throw "Android SDK nao encontrado. Ajuste sdk.dir em android/local.properties."
}

$env:ANDROID_HOME = $sdkPath
$env:ANDROID_SDK_ROOT = $sdkPath
$env:GRADLE_USER_HOME = Join-Path $safeTemp "gradle-home"
New-Item -ItemType Directory -Force -Path $env:GRADLE_USER_HOME | Out-Null
$env:CMAKE_BUILD_PARALLEL_LEVEL = "1"
if (Test-Path "C:\Program Files\Java\jdk-17") {
  $env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
}
$env:NODE_ENV = "production"

if (-not (Test-Path $androidDir)) {
  throw "Pasta android/ nao encontrada. Nao vou rodar prebuild para nao perder chaves. Restaure a pasta android/ e tente de novo."
}

# Atualiza so o sdk.dir. Nao mexe em keystore nem no resto de android/.
@"
sdk.dir=$($sdkPath.Replace('\', '\\'))
"@ | Set-Content -Path $localProps -Encoding ASCII
Write-Host "android/local.properties -> $sdkPath"

if ($env:WATCHMASTER_CLEAN_NATIVE -eq '1') {
  Write-Host "Limpando .cxx (cache nativo, sem mexer em keystore)..."
  & powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "clean-android-cxx.ps1")
} else {
  Write-Host "Mantendo cache nativo .cxx (defina WATCHMASTER_CLEAN_NATIVE=1 para limpar)."
}

Push-Location $androidDir
try {
  if (Test-Path ".\gradlew.bat") {
    & .\gradlew.bat --stop 2>$null
  }
  # arm64 evita 4 ABIs em paralelo, que deixa o Ninja em loop no Windows.
  & .\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a" --no-daemon
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  $apk = Get-ChildItem -Path "app\build\outputs\apk\release" -Filter "*.apk" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($apk) {
    Write-Host ""
    Write-Host "APK gerado:" -ForegroundColor Green
    Write-Host $apk.FullName
  }
} finally {
  Pop-Location
}
