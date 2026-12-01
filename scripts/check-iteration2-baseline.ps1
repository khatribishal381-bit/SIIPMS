# Bishal's Iteration 2 read-only baseline check.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-iteration2-baseline.ps1
# Does not modify tracked files, the database, or Git branches.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
Write-Host '=== SIIPMS Iteration 2 baseline ===' -ForegroundColor Cyan
foreach ($cmd in @('git', 'node', 'npm')) {
    $found = Get-Command $cmd -ErrorAction SilentlyContinue
    if (-not $found) { throw "Missing required command: $cmd" }
    Write-Host "[OK] $cmd available" -ForegroundColor Green
}
$branch = (& git branch --show-current).Trim()
Write-Host "Current branch: $branch"
if ($branch -ne 'integration/bishal-khatri-feedback-fixes') {
    Write-Warning 'You are not on the Iteration 2 integration branch.'
}
Write-Host 'Git status:'
& git status -sb
if ($LASTEXITCODE -ne 0) { throw 'git status failed' }
Write-Host 'Git author:'
& git config user.name
& git config user.email
Write-Host 'Required paths:'
foreach ($p in @('frontend/package.json','backend/package.json','backend/prisma/schema.prisma','qa/run-iteration1-tests.mjs','docs/iteration2/README.md')) {
    if (Test-Path $p) { Write-Host "[OK] $p" -ForegroundColor Green }
    else { Write-Warning "Missing: $p" }
}
Write-Host '=== Frontend production build ===' -ForegroundColor Cyan
& npm.cmd --prefix frontend run build
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed' }
Write-Host '=== Backend unit tests ===' -ForegroundColor Cyan
& npm.cmd --prefix backend test
if ($LASTEXITCODE -ne 0) { throw 'Backend unit tests failed' }
Write-Host '=== PASS: baseline build and unit tests ===' -ForegroundColor Green
Write-Host 'Note: This check does NOT validate the proposed Iteration 2 features.'
