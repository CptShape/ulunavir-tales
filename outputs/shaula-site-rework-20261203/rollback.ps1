[CmdletBinding(SupportsShouldProcess)]
param([switch]$Check)
$ErrorActionPreference='Stop'
$backup=Join-Path $PSScriptRoot 'before'
$root=(Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$expected=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'expected-after.json') -Raw | ConvertFrom-Json -AsHashtable
$files=@('index.html','src/main.js','src/reader-view.js')
foreach($file in $files){
  $target=Join-Path $root $file
  $stored=Join-Path $backup $file
  if(!(Test-Path -LiteralPath $stored -PathType Leaf)){ throw "Backup missing: $file" }
  if((Get-FileHash -LiteralPath $target).Hash -ne $expected[$file]){ throw "File changed after the redesign; restore manually to preserve newer work: $file" }
}
if($Check){ 'Backup and current file checks passed. No files changed.'; return }
foreach($file in $files){
  if($PSCmdlet.ShouldProcess($file,'Restore the pre-redesign file')){
    Copy-Item -LiteralPath (Join-Path $backup $file) -Destination (Join-Path $root $file)
  }
}
