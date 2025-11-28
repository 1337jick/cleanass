/* global __dirname */
const fs = require('fs');
const path = require('path');
const getSCSSVariables = require('./lib/get-scss-variables');

const spacingSCSSPath = path.resolve(__dirname, '../../stylesheets/settings/_spacing.scss');


const VAR_SPACING_VARIABLE = '$spacing-css-variable';
const VAR_SPACING_CLASSNAMES = '$spacing-classname-list';

function getFileContent (fileName) {
    return fs.readFileSync(fileName, {encoding: 'utf-8'});
}


function extractSpacingSettings (scss) {
    const variables = getSCSSVariables(scss);
    let classnamePostfixes = Object.keys(variables[VAR_SPACING_CLASSNAMES] || {});

    // Sort, integer keys are ordered, then all other keys are in order they were defined
    classnamePostfixes = classnamePostfixes.sort((a, b) => {
        if (!isNaN(a) && !isNaN(b)) {
            const aValue = parseFloat(a);
            const bValue = parseFloat(b);

            return aValue > bValue ? 1 : -1;
        } else {
            return 0;
        }
    });

    return {
        variable: variables[VAR_SPACING_VARIABLE] || {},
        classnamePostfixes: classnamePostfixes,
    };
}


// Colors and themes for `/example-...html` pages
module.exports = {
    getSpacingSettings: function () {
        try {
            return extractSpacingSettings(getFileContent(spacingSCSSPath));
        } catch (err) {
            return {};
        }
    }
};
