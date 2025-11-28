const merge = require('@videinfra/static-website-builder/lib/merge');

/**
 * Configuration when used together with PHP Symphony
 * For list of available options see https://github.com/videinfra/static-website-builder/wiki/Configuration
 *
 * To use this configuration file edit package.json
 *   "env": "php"
 */

// Remove only some of the files in root folder since there are PHP and other files too
exports.clean = {
    patterns: [
        // Remove everything from public assets folder
        // Note that images are not removed, because of pattern added by 'static-website-builder-images-plugin' plugin
        'assets/**/*',
        'favicon.ico',
        'robots.txt',
        'robots.txt.prod',
        'sw.js',
    ]
};

exports.html = {
    // Render only example HTML files
    development: {
        htmlmin: false,

        // Ignore all, except for example files
        ignore: [
            '**/*.*',
            '!examples/*.*',
        ],
    },

    // Disable HTML rendering in production mode
    production: false,
};

// Disable browsersync
exports.browserSync = false;

// Global output path
exports.paths = {
    dest: '../public',
};

// Since public path also contains files from symfony igonre sizereport
exports.sizereport = false;

module.exports = merge(require('./config'), exports);
