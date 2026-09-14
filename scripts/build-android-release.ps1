# Build APK release local (Windows)
# Requer: JDK 17, Android SDK em %LOCALAPPDATA%\Android\Sdk

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$androidDir = Join-Path $root "android"
$localProps = Join-Path $androidDir "local.properties"
$sdkPath = "C:\Users\TIAGO\AppData\Local\Android\Sdk"

$env:ANDROID_HOME = $sdkPath
$env:JAVA_HOME = "C:\Program Files\Java\jdk-17"
$env:NODE_ENV = "production"

if (-not (Test-Path $androidDir)) {
  Write-Host "Pasta android/ nao encontrada. Rodando prebuild..."
  Push-Location $root
  npx expo prebuild --platform android
  Pop-Location
}

if (-not (Test-Path $localProps)) {
  @"
sdk.dir=C:\\Users\\TIAGO\\AppData\\Local\\Android\\Sdk
"@ | Set-Content -Path $localProps -Encoding ASCII
  Write-Host "Criado android/local.properties"
}

Push-Location $androidDir

# Apenas arm64 = build mais rapido e menor uso de disco
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon

if ($LASTEXITCODE -eq 0) {
  $apk = Get-ChildItem -Path "app\build\outputs\apk\release" -Filter "*.apk" -Recurse | Select-Object -First 1
  if ($apk) {
    Write-Host ""
    Write-Host "APK gerado:" -ForegroundColor Green
    Write-Host $apk.FullName
  }
}

Pop-Location
exit $LASTEXITCODE
