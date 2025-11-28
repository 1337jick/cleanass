/* global __dirname */
const path = require('path');
const sourcePath = path.resolve(__dirname, '../../');

module.exports = {
    /**
     * Returns actual path to the project source folder in development mode
     * This is used in example dependency list to open actual file in VSCode when clicking a link
     *
     * @returns {string} Path to srouce folder
     */
    getSourcePath: function () {
        return global.production ? false : sourcePath;
    }
};
