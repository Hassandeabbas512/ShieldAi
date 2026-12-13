# ShieldAI remote sync helper.
# Usage:  .\sync-remotes.ps1
# Pushes local master to BOTH GitHub remotes:
#   origin -> ShieldAi      (master)
#   fyp    -> ShieldAI-FYP  (main)
# Commit your work first; this script only pushes.

$ErrorActionPreference = 'Stop'

Write-Host "== ShieldAI: syncing both remotes ==" -ForegroundColor Cyan

git push origin master
if ($LASTEXITCODE -ne 0) { throw "Push to origin (ShieldAi) failed." }

git push fyp master:main
if ($LASTEXITCODE -ne 0) { throw "Push to fyp (ShieldAI-FYP) failed." }

Write-Host "Both remotes synced." -ForegroundColor Green