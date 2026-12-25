# Star Projector Card

A custom Home Assistant dashboard card for a star projector, styled like the built-in tile card. It controls the main switch, the laser and the colored lamp from one place. No HACS add-ons are required.

## Features

- **Top row:** main switch, laser switch and lamp buttons, the name with the brightness percentage, and a brightness slider
- **Bottom row:** color (hue) slider
- Buttons always reflect the current state of their entities
- Both sliders are hidden while the lamp is off
- The lamp button and brightness slider take on the lamp's current color
- Clicking the name opens the lamp's more-info dialog

## Installation

1. Copy `star-projector-card.js` and `star-projector-card-editor.js` to `/config/www/`. If you had to create the `www` folder, restart Home Assistant.
2. Go to **Settings → Dashboards → ⋮ → Resources → Add resource**:
   - URL: `/local/star-projector-card.js?v=4`
   - Type: JavaScript module
3. Refresh your browser.

If you don't see **Resources**, enable **Advanced mode** in your user profile (needed on some Home Assistant versions).

## Configuration

Add the **Star projector card** from the card picker and set it up in the visual editor. Only the main card file needs to be added as a resource. You can also use YAML:

```yaml
type: custom:star-projector-card
name: Star projector
power: switch.star_projector
laser: switch.star_projector_laser
light: light.star_projector_light
```

| Option | Required | Default | Description |
| --- | --- | --- | --- |
| `power` | Yes | | Main switch entity |
| `laser` | Yes | | Laser switch entity |
| `light` | Yes | | Light entity of the lamp |
| `name` | No | Light's friendly name | Title shown on the card |
| `power_icon` | No | `mdi:power` | Icon of the main button |
| `laser_icon` | No | `mdi:laser-pointer` | Icon of the laser button |
| `light_icon` | No | `mdi:lightbulb` | Icon of the lamp button |

## Notes

- The color slider always sets full saturation.
- The brightness slider appears only if the light supports dimming, and the color slider only if it supports color.
- A button is disabled when its entity is missing or unavailable.
- State texts follow the Home Assistant interface language.

## Updating

After replacing the files, increase the `?v=` number in the resource URL and refresh the browser, so the cached copy isn't used.
