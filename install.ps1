<#
.SYNOPSIS
  Windows PowerShell all-in installer wrapper for agentic-coding-skills.
  Forwards arguments to scripts/install.mjs (requires Node.js 18+).
.EXAMPLE
  .\install.ps1 -All
  .\install.ps1 -All -DryRun
  .\install.ps1 -All -Agent antigravity -Scope global
#>
[CmdletBinding()]
param(
  [switch]$All,
  [switch]$DryRun,
  [string]$Agent,
  [ValidateSet('global', 'project')]
  [string]$Scope,
  [string]$Workspace,
  [string]$ContextModeModules,
  [switch]$SkipCodemap,
  [switch]$SkipRtk,
  [switch]$SkipContextMode,
  [switch]$SkipAgyFast,
  [switch]$SkipTokenStack,
  [switch]$Help,
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$ExtraArgs
)

$ErrorActionPreference = 'Stop'

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  Write-Error 'Node.js 18+ is required to run this installer. Install Node.js from https://nodejs.org/ or via: winget install OpenJS.NodeJS.LTS'
  exit 1
}

& node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)"
if ($LASTEXITCODE -ne 0) {
  $ver = (& node -v)
  Write-Error "Node.js 18+ is required (found $ver)."
  exit 1
}

$nodeArgs = New-Object System.Collections.Generic.List[string]
if ($All) { $nodeArgs.Add('--all') }
if ($DryRun) { $nodeArgs.Add('--dry-run') }
if ($Agent) { $nodeArgs.Add('--agent'); $nodeArgs.Add($Agent) }
if ($Scope) { $nodeArgs.Add('--scope'); $nodeArgs.Add($Scope) }
if ($Workspace) { $nodeArgs.Add('--workspace'); $nodeArgs.Add($Workspace) }
if ($ContextModeModules) { $nodeArgs.Add('--context-mode-modules'); $nodeArgs.Add($ContextModeModules) }
if ($SkipCodemap) { $nodeArgs.Add('--skip-codemap') }
if ($SkipRtk) { $nodeArgs.Add('--skip-rtk') }
if ($SkipContextMode) { $nodeArgs.Add('--skip-context-mode') }
if ($SkipAgyFast) { $nodeArgs.Add('--skip-agy-fast') }
if ($SkipTokenStack) { $nodeArgs.Add('--skip-token-stack') }
if ($Help) { $nodeArgs.Add('--help') }
if ($ExtraArgs) {
  foreach ($item in $ExtraArgs) {
    $nodeArgs.Add($item)
  }
}

$installerScript = Join-Path $PSScriptRoot 'scripts\install.mjs'
& node $installerScript @nodeArgs
exit $LASTEXITCODE
