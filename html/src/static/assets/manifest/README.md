# Apple touch icons, Manifest file, Favicon

Icons, which maybe used for bookmark, app, social, etc. needs to be defined. Icons needs to be in several sizes, each used by different browsers / devices / services.

Manifest file is a JSON file describing website, theme, etc.

## Generate all needed files

Use http://realfavicongenerator.net/ tool to generate html, manifest file, etc.
* use an icon AT LEAST 192x192 in size
* In "Favicon for iOS -> Assets" choose "Create all icons for iOS 7 and later"
* In "Favicon for iOS -> Assets" choose "Generate the corresponding precomposed icons"
* In "Favicon Generator Options -> Path" enter correct path, don't use root folder. For example "/manifest"
* Change all other settings as needed

## Icons

Some of the icons (most likely favicon) may not look good and will have to be replaced with designer made ones, please inform manager / designer what icons you need.
To find why icons were generated in those sizes check https://mathiasbynens.be/notes/touch-icons

## Meta links

Additionally to the given meta and link tags add one more:
``` html
<link rel="apple-touch-icon-precomposed" href="...path.../apple-touch-icon-precomposed.png">
```

## Manifest file

To the generated "manifest.json" file add:
* "description" property with content of the description meta tag
* "background_color" property if background is not white
* "description": "...",
* "background_color": "#ffffff",
