# Export the original vector artwork as opaque sRGB icons.
# The extra white margin on the maskable icon keeps the artwork inside a circular crop.
$ErrorActionPreference = 'Stop'
$icons = Join-Path $PSScriptRoot '../icons'
function Export-AtlasIcon {
    param([string]$Vector, [string]$Name, [int]$Size, [int]$DrawingSize = $Size)
    $inputPath = Join-Path $icons $Vector
    $outputPath = Join-Path $icons $Name
    magick -background white -density 288 $inputPath -resize "${DrawingSize}x${DrawingSize}" -gravity center -extent "${Size}x${Size}" -colorspace sRGB -strip "PNG24:$outputPath"
    if ($LASTEXITCODE -ne 0) { throw "Could not render $Name" }
}

Export-AtlasIcon 'favicon.svg' 'favicon-32.png' 32
Export-AtlasIcon 'alarm.svg' 'apple-touch-icon.png' 180
Export-AtlasIcon 'alarm.svg' 'alarm-192.png' 192
Export-AtlasIcon 'alarm.svg' 'alarm-512.png' 512
Export-AtlasIcon 'alarm.svg' 'maskable-512.png' 512 380
