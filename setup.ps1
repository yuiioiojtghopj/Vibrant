$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
python -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Python dependency installation failed.' }
npm.cmd ci --prefix frontend
if ($LASTEXITCODE -ne 0) { throw 'Frontend dependency installation failed.' }
$modelDir = Join-Path $PSScriptRoot 'public\models'
New-Item -ItemType Directory -Force -Path $modelDir | Out-Null
$modelPath = Join-Path $modelDir 'pose_landmarker_lite.task'
if (-not (Test-Path -LiteralPath $modelPath)) {
    Invoke-WebRequest -Uri 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task' -OutFile $modelPath
}
if ((Get-FileHash -Algorithm SHA256 -LiteralPath $modelPath).Hash -ne '59929E1D1EE95287735DDD833B19CF4AC46D29BC7AFDDBBF6753C459690D574A') { throw 'Pose model checksum mismatch.' }
Copy-Item -LiteralPath 'frontend\node_modules\@mediapipe\tasks-vision\wasm' -Destination $modelDir -Recurse -Force
npm.cmd run build --prefix frontend
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }
python migrate_mysql.py
if ($LASTEXITCODE -ne 0) { throw 'MySQL initialization failed. Check mysql.local.json.' }
Write-Host 'Ready. Run .\start.ps1 and open http://127.0.0.1:8765/'
