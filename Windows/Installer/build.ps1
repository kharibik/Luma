param([Parameter(Mandatory=$true)][string]$Wix)
$ErrorActionPreference='Stop'
$Wix=(Resolve-Path $Wix).Path
Set-Location -LiteralPath $PSScriptRoot
$root=(Resolve-Path '../..').Path
$out="$root\deps\installers"
New-Item $out -ItemType Directory -Force | Out-Null
$builds=@(
    @('WebView2','Windows\Luma.exe','EF1CAE01-E63B-4B87-95AB-15931BCC1C29','568A365E-CB55-43A5-9610-6BB6B79EECBD','Нужен Microsoft Edge WebView2 Runtime. Закройте старую Luma перед запуском.'),
    @('Gecko','Windows\Gecko\Luma-Gecko.exe','A0C7BF00-8C70-4613-B46F-7BFC4160AA13','CF1B4706-3C36-47FE-8EEF-27DB050B9C9E','Нужен Firefox x64. Экспериментальная версия с отдельным профилем и локальным WebDriver BiDi.')
)
foreach($build in $builds){
    $engine,$relative,$upgrade,$component,$description=$build
    $argsList=@("-dEngine=$engine","-dApp=$root\$relative","-dUpgrade=$upgrade","-dComponent=$component",
        "-dIcon=$root\Windows\Luma.ico","-dReadme=$out\$engine.txt","-dLicense=$root\LICENSE","-dDescription=$description")
    Set-Content -Encoding utf8 -LiteralPath "$out\$engine.txt" -Value "Luma 2.3 / $engine`r`n$description`r`nhttps://github.com/kharibik/Luma/releases/tag/v2.3`r`nCookie Guard можно отключить в настройках. Удаление приложения сохраняет профиль."
    & "$Wix\candle.exe" -nologo -arch x64 @argsList -out "$out\$engine.wixobj" Luma.wxs
    if($LASTEXITCODE){throw 'candle failed'}
    & "$Wix\light.exe" -nologo -ext WixUIExtension -cultures:ru-ru -sice:ICE91 -sice:ICE64 -out "$out\Luma-Windows-2.3-$engine-x64.msi" "$out\$engine.wixobj"
    if($LASTEXITCODE){throw 'light failed'}
}
