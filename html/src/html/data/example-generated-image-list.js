/* global __dirname */
const path = require('path');
const url = require('url');

// url.pathToFileURL is needed for Windows
const configPath = url.pathToFileURL(path.resolve(__dirname, '../../../config/config-images-sizes.js'));

module.exports = {
    getGeneratedImageListConfig: function () {
        return import(configPath).then(function (config) {
            return config.default;
        });
    }
};
