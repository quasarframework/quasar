---
title: Color Picker
desc: The QColorPicker Vue component provides a way for the user to input colors.
keys: QColorPicker
examples: QColor
related:
  - /quasar-utils/color-utils
---

The QColor component provides a method to input colors.

> [!NOTE]
> For handling colors, also check out [Quasar Color Utils](/quasar-utils/color-utils).

<DocApi file="QColor" />

## Usage

### Basic

<DocExample title="Basic" file="Basic" />

The alpha channel keeps the precision of the model: every HEXA byte and every `rgba()` decimal survives a round trip through the picker, so the Tune view's alpha field can show a decimal (`#80` is `50.2`%).

### With QInput

<DocExample title="Input" file="Input" />

There are **helpers** for QInput `rules` prop: [full list](https://github.com/quasarframework/quasar/blob/dev/ui/src/utils/patterns/patterns.js). You can use these for convenience or write the string specifying your [custom needs](/vue-components/input#internal-validation).

Examples: "hexColor", "rgbOrRgbaColor", "anyColor".

More info: [QInput](/vue-components/input).

### No header or footer

You can choose if you don't want to render the header and/or footer, like in example below:

<DocExample title="No header/footer" file="NoHeaderFooter" />

### Custom default view

You can also pick the default view, like in example below, where we also specify we don't want to render the header and footer. The end result generates a nice color palette that the user can pick from:

<DocExample title="Custom default view" file="CustomDefaultView" />

In the palette view, picking a color without an alpha channel keeps the alpha of the current model. The exception is `format-model` set to `hex` or `rgb`, where the result never has an alpha.

### Custom palette

<DocExample title="Custom palette" file="CustomPalette" />

### Palette slot <q-badge label="v2.31+" />

The `palette` slot replaces the default swatches of the palette view while keeping the Spectrum and Tune views and the view switcher. Its scope carries the colors (`palette`), a `select(color)` function and an `editable` flag, so you decide the layout and the labels. The default swatches are keyboard and screen reader accessible (see the Accessibility section below); keep yours that way too.

<DocExample title="Palette slot" file="PaletteSlot" />

### Force dark mode

<DocExample title="Force dark mode" file="Dark" />

### Default value

<DocExample title="Default value" file="DefaultValue" />

### Lazy update

<DocExample title="Lazy model" file="LazyModel" />

### Disable and readonly

<DocExample title="Disable and readonly" file="DisableReadonly" />

### Native form submit

When dealing with a native form which has an `action` and a `method` (eg. when using Quasar with ASP.NET controllers), you need to specify the `name` property on QColor, otherwise formData will not contain it (if it should):

<DocExample title="Native form" file="NativeForm" />

## Accessibility <q-badge label="v2.25+" />

All three views are keyboard and screen reader accessible: the Tune view through its native text/number inputs plus sliders, and, since v2.31, the Spectrum view through its spectrum panel and the Palette view through its swatches.

The spectrum panel is a slider (`role="slider"`) named by the localized `colorPicker.spectrum` label; since it drives two axes at once, its accessible value spells both out (`colorPicker.saturation` and `colorPicker.brightness`, e.g. "Saturation 40%, Brightness 70%"). It is a <kbd>Tab</kbd> stop: <kbd>Left</kbd>/<kbd>Right</kbd> change the saturation and <kbd>Up</kbd>/<kbd>Down</kbd> the brightness by one percent (ten with <kbd>Shift</kbd>), <kbd>Home</kbd>/<kbd>End</kbd> jump to zero/full saturation and <kbd>PageUp</kbd>/<kbd>PageDown</kbd> change the brightness by ten percent. Like the sliders next to it, the panel emits `change` once the key is released.

The palette swatches are buttons named by their color value, wrapped in a group carrying the localized `colorPicker.palette` label, and the swatch matching the current model is exposed as pressed. The palette holds a single <kbd>Tab</kbd> stop (the selected swatch, else the first one); the arrow keys move between swatches (<kbd>Up</kbd>/<kbd>Down</kbd> by one visual row), <kbd>Home</kbd>/<kbd>End</kbd> jump to the first/last swatch and <kbd>Enter</kbd>/<kbd>Space</kbd> pick the focused one. Swatches rendered through the `palette` slot are yours to make accessible.

The parts that are exposed carry localized accessible names from the [Quasar Language Pack](/options/quasar-language-packs) (`colorPicker.*`): the view tabs, the header's color value field and the hue/opacity sliders, none of which the consumer can name from the outside.

A `disable`d QColor exposes `aria-disabled="true"` on its root element. A `readonly` or `disable`d picker also drops the spectrum panel and the swatches out of the Tab order, the way its sliders do, while the spectrum panel keeps reporting the current color with `aria-readonly`/`aria-disabled`.
