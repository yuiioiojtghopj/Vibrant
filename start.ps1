$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath 'public\ui\index.html')) { throw 'Run .\setup.ps1 first.' }
python migrate_mysql.py
if ($LASTEXITCODE -ne 0) { throw 'MySQL initialization failed. Check mysql.local.json and the local MySQL service.' }
Write-Host 'Open http://127.0.0.1:8765/ in your browser. Ctrl+C stops the application.'
python .\server.py
