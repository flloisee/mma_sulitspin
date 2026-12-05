#!/usr/bin/env python3
"""Generate the SulitSpin app icon and splash from one deterministic wheel drawing."""
import math
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

SIZE = 1024
CENTER = SIZE / 2
OUTER = 390
INNER = 120
INK = "#0B0C10"
GOLD = "#F4C95D"
SLICES = [
    (1, "#2A2F3D"), (0, "#1B1E27"), (2, "#4A3B1E"), (1, "#2A2F3D"),
    (0, "#1B1E27"), (3, "#5C471C"), (1, "#2A2F3D"), (5, "#8A6420"),
    (0, "#1B1E27"), (1, "#2A2F3D"), (2, "#4A3B1E"), (10, "#B98625"),
    (0, "#1B1E27"), (1, "#2A2F3D"), (50, GOLD), (0, "#1B1E27"),
]


def polar(angle, radius, cx=CENTER, cy=CENTER):
    rad = math.radians(angle)
    return cx + radius * math.cos(rad), cy + radius * math.sin(rad)


def wheel_markup(cx, cy, radius):
    parts = []
    step = 360 / len(SLICES)
    for index, (_, fill) in enumerate(SLICES):
        start = index * step - 90
        end = start + step
        x1, y1 = polar(start, radius, cx, cy)
        x2, y2 = polar(end, radius, cx, cy)
        parts.append(
            f'<path d="M {cx} {cy} L {x1:.2f} {y1:.2f} '
            f'A {radius} {radius} 0 0 1 {x2:.2f} {y2:.2f} Z" '
            f'fill="{fill}" stroke="{INK}" stroke-width="3"/>'
        )
    parts.append(
        f'<circle cx="{cx}" cy="{cy}" r="{radius}" fill="none" '
        f'stroke="{GOLD}" stroke-width="10" opacity="0.9"/>'
    )
    parts.append(
        f'<circle cx="{cx}" cy="{cy}" r="{radius * 0.26}" fill="{GOLD}" '
        f'stroke="{INK}" stroke-width="8"/>'
    )
    px, py = polar(-90, radius + 18, cx, cy)
    parts.append(
        f'<path d="M {px - 30} {py - 34} L {px + 30} {py - 34} L {px} {py + 26} Z" '
        f'fill="{GOLD}" stroke="{INK}" stroke-width="6"/>'
    )
    return "\n".join(parts)


ICON = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%">
      <stop offset="0%" stop-color="#1A1D27"/>
      <stop offset="100%" stop-color="{INK}"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="{GOLD}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="{GOLD}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="{SIZE}" height="{SIZE}" rx="220" fill="url(#bg)"/>
  <circle cx="{CENTER}" cy="{CENTER}" r="430" fill="url(#glow)"/>
  {wheel_markup(CENTER, CENTER, OUTER)}
  <circle cx="{CENTER}" cy="{CENTER - OUTER - 40}" r="14" fill="{GOLD}"/>
</svg>
"""

SPLASH = f"""<svg xmlns="http://www.w3.org/2000/svg" width="{SIZE}" height="{SIZE}" viewBox="0 0 {SIZE} {SIZE}">
  <defs>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="{GOLD}" stop-opacity="0.28"/>
      <stop offset="70%" stop-color="{GOLD}" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="{GOLD}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="{CENTER}" cy="{CENTER}" r="480" fill="url(#glow)"/>
  {wheel_markup(CENTER, CENTER, 320)}
</svg>
"""


def main():
    icon_svg = ASSETS / "icon.svg"
    splash_svg = ASSETS / "splash-icon.svg"
    icon_svg.write_text(ICON)
    splash_svg.write_text(SPLASH)
    subprocess.run(
        ["rsvg-convert", "-w", str(SIZE), "-h", str(SIZE), str(icon_svg),
         "-o", str(ASSETS / "icon.png")],
        check=True,
    )
    subprocess.run(
        ["rsvg-convert", "-w", str(SIZE), "-h", str(SIZE), str(splash_svg),
         "-o", str(ASSETS / "splash-icon.png")],
        check=True,
    )
    print("generated assets/icon.png and assets/splash-icon.png")


if __name__ == "__main__":
    main()
