$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$runner = Join-Path $PSScriptRoot 'six.cjs'
$record = Join-Path $PSScriptRoot 'run-six'
if (Test-Path -LiteralPath $record) { throw 'Local run already reserved. No additional requests allowed.' }
$release = git -C $root rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or $release -notmatch '^[0-9a-f]{40}$') { throw 'Cannot verify release.' }
Write-Host "Current release $release"
$authorization = Read-Host 'Only after separate owner authorization for all six new requests, type the approved full release SHA'
if ($authorization -cne $release) { throw 'No matching authorization. No requests sent.' }
$node = (Get-Command node.exe -CommandType Application).Source
$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = $node
$start.WorkingDirectory = $root
$start.Arguments = '--require tsx/cjs "' + $runner + '" --live-free-confirmed ' + $release
$start.UseShellExecute = $false
$start.RedirectStandardInput = $true
$start.CreateNoWindow = $true
foreach ($name in @($start.EnvironmentVariables.Keys)) {
  if ($name -match '^(GROQ_|UPSTASH_|AI_|NODE_|DEBUG|SSLKEYLOGFILE|HTTPS?_PROXY|ALL_PROXY)') {
    $start.EnvironmentVariables.Remove($name)
  }
}
$confirm = Read-Host 'Confirm this key belongs to a Groq Free organization with paid usage disabled. Type FREE to run cases 1-6 only'
if ($confirm -cne 'FREE') { throw 'Free tier not confirmed. No requests sent.' }
$secret = Read-Host 'Groq API key (private, this process only)' -AsSecureString
$ptr = [IntPtr]::Zero
$child = New-Object System.Diagnostics.Process
$child.StartInfo = $start
try {
  if ($secret.Length -lt 24 -or $secret.Length -gt 204) { throw 'Invalid key length. No request sent.' }
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
  if (-not $child.Start()) { throw 'Runner could not start.' }
  try {
    for ($i = 0; $i -lt $secret.Length; $i++) {
      $child.StandardInput.Write([char][Runtime.InteropServices.Marshal]::ReadInt16($ptr, 2 * $i))
    }
  } finally { $child.StandardInput.Close() }
} finally {
  if ($ptr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
  $secret.Dispose()
}
$child.WaitForExit()
$exitCode = $child.ExitCode
$child.Dispose()
Write-Host (Join-Path $record 'report.md')
if ($exitCode -ne 0) { throw 'Evaluation stopped. Preserve all records. Do not retry.' }
