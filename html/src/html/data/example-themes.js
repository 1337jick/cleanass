/* global __dirname */
const fs = require('fs');
const path = require('path');
const colorsSCSSPath = path.resolve(__dirname, '../../stylesheets/settings/_colors.scss');
const content = fs.readFileSync(colorsSCSSPath, {encoding: 'utf-8'});
const getSCSSVariables = require('./lib/get-scss-variables');
const capitalize = require('./lib/capitalize');
const getColorNames = require('./lib/get-color-names');

// Get variables
const scssVariables = getSCSSVariables(content);


const VAR_DESIGN_SYSTEM = '$color-design-system';
const VAR_THEMES = '$color-themes';

// Debug:
// console.log(JSON.stringify(scssVariables, null, ' '));

// Colors and themes for `/example-...html` pages
module.exports = {
    // Design system colors
    designSystemColors: getColorNames(scssVariables[VAR_DESIGN_SYSTEM]),

    // List of color themes, hardcoded because sub-keys in the list
    // we can't get list of themes like this
    themes: Object.keys(scssVariables[VAR_THEMES] || {}).map((name) => {
        if (name !== 'print') {
            return {
                title: capitalize(name),
                class: `ui-${ name }`,
            };
        } else {
            return null;
        }
    }).filter((theme) => !!theme),

    // List of colors in all color themes
    themeColors: getColorNames(scssVariables[VAR_THEMES], true /* themed */),
};
