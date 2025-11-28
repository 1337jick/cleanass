/* global __dirname */
const fs = require('fs');
const path = require('path');
const getClassNames = require('./lib/get-class-names');
const getSCSSVariables = require('./lib/get-scss-variables');

const textSizesSCSSPath = path.resolve(__dirname, '../../stylesheets/settings/_text.scss');
const textStyleSCSSPath = path.resolve(__dirname, '../../stylesheets/components/text/_styles.scss');


const VAR_SIZES = '$text-sizes';

function getFileContent (fileName) {
    return fs.readFileSync(fileName, {encoding: 'utf-8'});
}

/**
 * Extract text sizes from SCSS variable
 *
 * @param {string} content SCSS file content
 * @returns {array} List of text sizes with 'name' and 'sizes' properties
 */
function extractTextSizes (content) {
    const variables = getSCSSVariables(content);

    const textSizesSource = variables[VAR_SIZES];
    const textSizes = {};
    const textSizeDefinitions = {};
    const breakpoints = [];
    let ns = 0;

    for (let breakpoint in textSizesSource) {
        if (breakpoint !== 'print') {
            for (let styleName in textSizesSource[breakpoint]) {
                const varName = textSizesSource[breakpoint][styleName]; // eg. $text-h1

                if (breakpoints.indexOf(breakpoint) === -1) {
                    breakpoints.push(breakpoint);
                }

                if (typeof varName === 'string') {
                    const outputName = varName.replace('$', ''); // eg. text-h1

                    textSizes[styleName] = textSizes[styleName] || {};
                    textSizes[styleName][breakpoint] = outputName;

                    // List of definitions
                    if (!(outputName in textSizeDefinitions) && (varName in variables)) {
                        textSizeDefinitions[outputName] = variables[varName];
                    }
                } else {
                    const outputName = 'custom-' + (++ns);

                    textSizes[styleName] = textSizes[styleName] || {};
                    textSizes[styleName][breakpoint] = outputName;
                    textSizeDefinitions[outputName] = varName;
                }
            }
        }
    }

    // Sort object by breakpoint name and add empty string as breakpoint
    // values if they are missing
    for (let sizeName in textSizes) {
        const size = textSizes[sizeName];

        textSizes[sizeName] = breakpoints.reduce((output, breakpoint) => {
            output[breakpoint] = size[breakpoint] || '';
            return output;
        }, {});
    }

    return {
        sizes: textSizes,
        definitions: textSizeDefinitions,
    };
}


// Colors and themes for `/example-...html` pages
module.exports = {
    textSizes: function () {
        try {
            return extractTextSizes(getFileContent(textSizesSCSSPath));
        } catch (err) {
            return {};
        }
    },
    textClassNames: function () {
        try {
            return getClassNames(getFileContent(textStyleSCSSPath));
        } catch (err) {
            console.error(err);
            return [];
        }
    }
};


getClassNames(getFileContent(textStyleSCSSPath));
