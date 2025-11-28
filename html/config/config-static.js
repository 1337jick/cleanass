const merge = require('@videinfra/static-website-builder/lib/merge');

/**
 * Configuration when used as static site
 * For list of available options see https://github.com/videinfra/static-website-builder/wiki/Configuration
 *
 * To use this configuration file edit package.json
 *   "env": "static"
 */

exports.html = {
    // Disable HTML minification
    // htmlmin: false,

    // Glob list of files, which to ignore
    // see https://gulpjs.com/docs/en/getting-started/explaining-globs/
    ignore: [
        'shared/**/*',
        'partials/**/*',
        'macros/**/*',
        'layouts/**/*',
        'examples/partials/**/*',
        'examples/macros/**/*',
        'examples/layouts/**/*',
    ],

    // Uncomment to NOT generate example pages when running `npm run production`, will
    // be generated ONLY when running `npm run watch`
    // production: {
    //     ignore: [
    //         'examples/**/*',
    //     ],
    // },

    // Enable version numbers when using asset() twig filter
    version: true,
};

exports.clean = {
    patterns: [
        // Remove everything from public folder
        // Note that images are not removed, because of pattern added by 'static-website-builder-images-plugin' plugin
        '**/*.*',
    ],
};

// Paths
exports.paths = {
};


module.exports = merge(require('./config'), exports);
