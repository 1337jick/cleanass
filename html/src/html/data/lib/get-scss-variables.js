// Very primitive REGEX scss parser
const REGEX_MAP_VARIABLE_DEFINITION = /(\$[a-z-0-9-_]+)[\s\t\r\n]*:[\s\t\r\n]*\(/i;
const REGEX_VARIABLE_DEFINITION = /(\$[a-z-0-9-_]+)[\s\t\r\n]*:[\s\t\r\n]*([^(]+);/i;
const REGEX_MAP_DEFINITION = /[\s\t\r\n]*("([^"]+)"|'([^']+)'|([a-z0-9-_\s+]+))[\s\t\r\n]*:[\s\t\r\n]*\(/i;
const REGEX_ARR_DEFINITION = /[\s\t\r\n]*\(/i;
const REGEX_VAR_DEFINITION = /[\s\t\r\n]*("([^"]+)"|'([^']+)'|([a-z0-9-_\s+]+))[\s\t\r\n]*:[\s\t\r\n]*(.*?),/i;
const REGEX_VAR_FUNCTION = /:[\s\t\r\n]*[a-z0-9-_]+\(/;

/**
 * Returns SCSS value definition, handles function inside the value, eg. `aaa: linear-gradient(...),`
 * @param {string} scss SCSS
 * @returns {object} Match
 */
function getSCSSVarDefinition (scss) {
    let nextValue = scss.match(REGEX_VAR_DEFINITION);

    if (nextValue) {
        const fnMatch = nextValue[0].match(REGEX_VAR_FUNCTION);
        if (fnMatch) {
            const index = getSCSSBoundaries(scss, ',');
            if (index) {
                const nextValueNew = [
                    scss.substr(0, index + 1),
                    null,
                    nextValue[2],
                    nextValue[3],
                    nextValue[4],
                    scss.substr(fnMatch.index + 1, index - fnMatch.index - 1),
                ];

                nextValueNew.index = nextValue.index;

                return nextValueNew;
            }
        }
    }

    return nextValue;
}

/**
 * Returns a list of SCSS variables defined
 *
 * @param {string} scss SCSS source
 * @returns {object|array|string} List of SCSS variable values or SCSS variable value
 * @protected
 */
function getSCSSValue (scss) {
    let value = {};
    let index = 0;

    // Look for map with start `(` symbol or variable with
    let nextMap = scss.substr(index).match(REGEX_MAP_DEFINITION);
    let nextArr = scss.substr(index).match(REGEX_ARR_DEFINITION);
    let nextValue = getSCSSVarDefinition(scss.substr(index));

    while (nextMap || nextValue || nextArr) {
        if (nextArr && (!nextMap || (nextArr.index <= nextMap.index)) && (!nextValue || (nextArr.index <= nextValue.index))) {
            // Array
            index += nextArr.index + nextArr[0].length;
            const valueLength = getSCSSBoundaries(scss.substr(index));

            if (!Array.isArray(value)) {
                value = [];
            }

            value.push(getSCSSValue(scss.substr(index, valueLength)));

            index += valueLength + 1;
        } else if (nextMap && (!nextValue || nextMap.index <= nextValue.index)) {
            // Map
            index += nextMap.index + nextMap[0].length;
            const valueLength = getSCSSBoundaries(scss.substr(index));
            const valueName = nextMap[2] || nextMap[3] || nextMap[4].replace(/\+/g, ''); // unquoted "+" is string concatenation in SCSS
            value[valueName] = getSCSSValue(scss.substr(index, valueLength));

            index += valueLength + 1;
        } else if (nextValue) {
            // Value
            index += nextValue.index + nextValue[0].length;

            const valueName = nextValue[2] || nextValue[3] || nextValue[4].replace(/\+/g, ''); // unquoted "+" is string concatenation in SCSS
            value[valueName] = isNaN(nextValue[5]) ? nextValue[5] : parseFloat(nextValue[5]);
        }

        nextMap = scss.substr(index).match(REGEX_MAP_DEFINITION);
        nextArr = scss.substr(index).match(REGEX_ARR_DEFINITION);
        nextValue = getSCSSVarDefinition(scss.substr(index));
    }

    return value;
}

/**
 * Returns index of closing `)` symbol
 *
 * @param {string} scss SCSS source
 * @returns {number} index of closing `)` symbol
 * @protected
 */
function getSCSSBoundaries (scss, char = null) {
    let bracketCount = 0;
    let isEscapeChar = false;
    let inSingleQuote = false;
    let inDoubleQuote = false;

    for (let i = 0; i < scss.length; i++) {
        if (scss[i] === '\\') {
            isEscapeChar = !isEscapeChar;
            continue;
        }

        if (!isEscapeChar) {
            if (!inSingleQuote && !inDoubleQuote && scss[i] === '(') {
                bracketCount++;
            } else if (!inSingleQuote && !inDoubleQuote && scss[i] === ')') {
                bracketCount--;
                if (bracketCount < 0) {
                    return i;
                }
            } else if (scss[i] === '\'' && !inDoubleQuote) {
                inSingleQuote = !inSingleQuote;
            } else if (scss[i] === '"' && !inSingleQuote) {
                inDoubleQuote = !inDoubleQuote;
            } else if (char && scss[i] === char && !inSingleQuote && !inDoubleQuote && bracketCount === 0) {
                return i;
            }
        }

        isEscapeChar = false;
    }

    return 0;
}

/**
 * Removes comments from the code
 *
 * @param {string} scss SCSS source
 * @returns {string} SCSS source without comments
 * @protected
 */
function removeComments (scss) {
    scss = scss.replace(/\/\/.*/g, '');
    scss = scss.replace(/\/\*[\s\S]*?\*\//g, '');

    return scss;
}

/**
 * Returns a an object with all SCSS variables and their values
 *
 * @param {string} scss SCSS source
 * @returns {object} SCSS variables
 */
module.exports = function getSCSSVariables (scss) {
    scss = removeComments(scss);


    const variables = {};
    let   match = null;
    let   index = 0;

    while ((match = scss.substr(index).match(REGEX_MAP_VARIABLE_DEFINITION))) {
        index += match.index + match[0].length;

        const valueLength = getSCSSBoundaries(scss.substr(index));
        variables[match[1]] = getSCSSValue(scss.substr(index, valueLength));

        index += valueLength + 1;
    }

    index = 0;
    while ((match = scss.substr(index).match(REGEX_VARIABLE_DEFINITION))) {
        index += match.index + match[0].length;

        const valueLength = match[0].length;
        variables[match[1]] = match[2];

        index += valueLength + 1;
    }

    return variables;
};

