# Original geometric launcher mark; no downloaded artwork or bundled font.
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$assetDirectory = Join-Path $root 'assets'
New-Item -ItemType Directory -Force -Path $assetDirectory | Out-Null
$bitmap = New-Object System.Drawing.Bitmap 1024,1024
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$navy = [System.Drawing.ColorTranslator]::FromHtml('#10172B')
$cream = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#F7F4EC'))
$teal = New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml('#49E1D0'))
$ink = New-Object System.Drawing.SolidBrush $navy
$graphics.Clear($navy)
$graphics.FillRectangle($teal,190,180,600,680)
$graphics.FillRectangle($cream,230,140,600,680)
$diamond = [System.Drawing.Point[]]@([System.Drawing.Point]::new(530,220),[System.Drawing.Point]::new(600,300),[System.Drawing.Point]::new(530,380),[System.Drawing.Point]::new(460,300))
$graphics.FillPolygon($teal,$diamond)
# Digits are hand-defined 3x5 geometry, rather than font outlines.
$digits = @('111100111001111','111101101101111','111001111100111')
for ($digit = 0; $digit -lt 3; $digit++) {
  for ($cell = 0; $cell -lt 15; $cell++) {
    if ($digits[$digit][$cell] -eq '1') {
      $x = 285 + $digit * 165 + ($cell % 3) * 44
      $y = 460 + [math]::Floor($cell / 3) * 44
      $graphics.FillRectangle($ink,$x,$y,38,38)
    }
  }
}
$bitmap.Save((Join-Path $assetDirectory 'icon.png'),[System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose(); $bitmap.Dispose(); $cream.Dispose(); $teal.Dispose(); $ink.Dispose()
