/* global __dirname */
const path = require('path');
const fs = require('fs');
const iconDirectoryPath = path.resolve(__dirname, '../../icons');

const REGEX_IS_VALID_FILENAME = /^[^_]{1}.*\.svg$/;
const REGEX_WIDTH = /width="([\d.]+)"/;
const REGEX_HEIGHT = /height="([\d.]+)"/;

/**
 * Returns icon width and height from filename
 *
 * @param {string} fileName SVG filename
 * @returns {object|null} Icon size as { width: ..., height: ... }
 */
function getSVGSize (fileName) {
    try {
        const svg = fs.readFileSync(fileName, { encoding: 'utf8' });
        const width = svg.match(REGEX_WIDTH);
        const height = svg.match(REGEX_HEIGHT);

        if (width && height) {
            return {
                width: parseFloat(width[1]),
                height: parseFloat(height[1]),
            };
        } else {
            return null;
        }
    } catch (err) {
        return null;
    }
}

/**
 * Returns list of icons where each icon is { id: '...', width: ..., height: ... }
 *
 * @returns {array} Icon list
 */
function getIconList () {
    try {
        const files = fs.readdirSync(iconDirectoryPath);
        return files.filter((file) => {
            return REGEX_IS_VALID_FILENAME.test(file);
        }).map((file) => {
            const size = getSVGSize(path.resolve(iconDirectoryPath, file));
            if (size) {
                return {
                    id: path.basename(file, '.svg'),
                    width: size.width,
                    height: size.height,
                };
            } else {
                return null;
            }
        }).filter((file) => !!file);
    } catch (err) {
        return [];
    }
}

module.exports = {
    getExampleIcons: getIconList
};
