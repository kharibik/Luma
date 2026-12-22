$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$deps = Join-Path (Split-Path (Split-Path $PSScriptRoot)) 'deps'
New-Item $deps -ItemType Directory -Force | Out-Null
$payload=Join-Path $deps 'Luma-Gecko.zip'
$utf8=[Text.UTF8Encoding]::new($false)
$script=Get-Content -Raw -Encoding utf8 -LiteralPath '../../Privacy/cookie-guard.js'
$wrapper="browser.storage.local.get({guard:true}).then(({guard})=>{ if (!guard) return;`n"+$script+"`n});"
[IO.File]::WriteAllText((Join-Path $deps 'cookie-guard.js'),$wrapper,$utf8)
$zip=[IO.Compression.ZipArchive]::new([IO.File]::Open($payload,'Create'),[IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($asset in 'manifest.json','home.html','home.js','home.css','popup.html','start.js','../lake.png','../mark.svg',"$deps/cookie-guard.js") {
        $path=(Resolve-Path -LiteralPath $asset).Path
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$path,[IO.Path]::GetFileName($path))|Out-Null
    }
} finally {$zip.Dispose()}
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32icon:../Luma.ico /win32manifest:../Luma.manifest /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll "/resource:$payload,Luma.zip" /out:Luma-Gecko.exe Launcher.cs
if($LASTEXITCODE){throw 'Gecko launcher build failed'}
