$Host.UI.RawUI.WindowTitle = "Language City Preview"
Set-Location -LiteralPath $PSScriptRoot

Write-Host "========================================"
Write-Host "Language City 本地与手机预览"
Write-Host "========================================"
Write-Host ""

if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    Write-Host "未检测到 Node.js，无法启动。" -ForegroundColor Red
    return
}

if (-not (Test-Path -LiteralPath "node_modules\vinext\dist\cli.js")) {
    Write-Host "项目依赖不可用，请运行 pnpm.cmd install。" -ForegroundColor Red
    return
}

$lanIp = $null
try {
    # Ask Windows which network interface it actually uses to reach the internet.
    # This avoids accidentally selecting VPN and virtual adapter addresses.
    $probe = [Net.Sockets.UdpClient]::new()
    try {
        $probe.Connect("8.8.8.8", 53)
        $lanIp = $probe.Client.LocalEndPoint.Address.IPAddressToString
    } finally {
        $probe.Dispose()
    }
} catch {}

Write-Host "正在启动，请稍候……" -ForegroundColor Cyan
Write-Host "电脑访问：http://localhost:3000"
if ($lanIp) {
    Write-Host "手机访问：http://${lanIp}:3000" -ForegroundColor Green
} else {
    Write-Host "未能自动读取手机访问地址。请在 PowerShell 运行 ipconfig 查看 IPv4 地址。" -ForegroundColor Yellow
}
Write-Host "首次启动若出现 Windows 防火墙提示，请勾选“专用网络”并允许访问。"
Write-Host "请保留此窗口；关闭窗口即可停止预览。"
Write-Host ""

Start-Job -ScriptBlock {
    $url = "http://localhost:3000"
    for ($i = 0; $i -lt 90; $i++) {
        try {
            $response = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 1
            if ($response.StatusCode -ge 200) {
                Start-Process $url
                return
            }
        } catch {}
        Start-Sleep -Seconds 1
    }
} | Out-Null

& node.exe "node_modules\vinext\dist\cli.js" dev --hostname 0.0.0.0 --port 3000

Write-Host ""
Write-Host "服务器已经停止。请保留本窗口，并把上方最后几行截图发给我。" -ForegroundColor Yellow
