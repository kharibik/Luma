$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$version = '1.0.4370.26'
$deps = Join-Path (Split-Path -Parent $PSScriptRoot) 'deps'
New-Item $deps -ItemType Directory -Force | Out-Null
if (!(Test-Path "$deps/wv2.zip")) {
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile "$deps/wv2.zip" -UseBasicParsing
}
if ((Get-FileHash "$deps/wv2.zip").Hash -ne '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4') { throw 'Unexpected WebView2 package' }
if (!(Test-Path "$deps/wv2/lib/net462/Microsoft.Web.WebView2.Core.dll")) {
    Expand-Archive "$deps/wv2.zip" "$deps/wv2" -Force
}
$core = "$deps/wv2/lib/net462/Microsoft.Web.WebView2.Core.dll"
$loader = "$deps/wv2/runtimes/win-x64/native/WebView2Loader.dll"
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$flags = @('/nologo','/target:winexe','/platform:x64','/optimize+','/utf8output','/codepage:65001','/win32icon:Luma.ico','/win32manifest:Luma.manifest',
    "/r:$core",'/r:System.IO.Compression.dll','/r:System.Web.Extensions.dll','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',
    "/resource:$core,Core.dll","/resource:$loader,WebView2Loader.dll")
# Compose the local UI without adding origins or changing WebView2 routing.
$parts = @('../Motion/runtime.js', 'motion.js', 'ui.js')
$bundle = Join-Path $deps 'ui.js'
$source = $parts | ForEach-Object { Get-Content -Raw -Encoding utf8 -LiteralPath $_ }
[IO.File]::WriteAllText($bundle, ($source -join "`n;`n"), [Text.UTF8Encoding]::new($false))
$flags += "/resource:$bundle,ui.js"
foreach ($asset in 'index.html','style.css','lake.png','mark.svg','WebView2-LICENSE.txt','WebView2-NOTICE.txt') { $flags += "/resource:$asset,$asset" }
$flags += '/resource:../Privacy/cookie-guard.js,cookie-guard.js'
$flags += '/out:Luma.exe'
& $compiler @flags Program.cs Browser.cs Pair.cs Store.cs
if ($LASTEXITCODE) { throw 'Build failed' }
