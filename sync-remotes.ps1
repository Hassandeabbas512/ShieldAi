# ShieldAI remote sync helper.
# Usage:  .\sync-remotes.ps1
# Pushes local master to the single canonical GitHub remote:
#   origin -> ShieldAi (master)
# Commit your work first; this script only pushes.

$ErrorActionPreference = 'Stop'

Write-Host "== ShieldAI: pushing to origin ==" -ForegroundColor Cyan

git push origin master
if ($LASTEXITCODE -ne 0) { throw "Push to origin (ShieldAi) failed." }

Write-Host "Origin synced." -ForegroundColor Green