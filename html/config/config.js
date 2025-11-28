/* global __dirname */
const path = require('path');

/**
 * Configuration common for static and PHP symphony sites
 * For list of available options see https://github.com/videinfra/static-website-builder/wiki/Configuration
 */

exports.browserSync = {
    // Enable CORS header for development
    development: {
        cors: true,

        // Custom port
        // port: 3000,

        // Disable sync
        ghostMode: {
            clicks: false,
            forms: false,
            scroll: false,
            location: false,
        },

        // Make .html file extension optional
        server: {
            serveStaticOptions: {
                extensions: ['html']
            }
        },

        // HTTPS certificates for dev server
        https: {
            cert: path.resolve(__dirname, './ssl/website-starter-localhost.crt'),
            key: path.resolve(__dirname, './ssl/website-starter-localhost.key'),
        },
    }
};

exports.html = {
    // Additional TWIG filters and functions
    twig: {
        filters: [
            // Fake "trans" filter, it returns same value
            {
                name: 'trans',
                func: function (data, args) {
                    return (args[1] ? args[1] + '.' : '') + data;
                }
            },
            // Fake "vigtext" filter, it returns same value
            {
                name: 'vigtext',
                func: function (data, _args) {
                    // _args are [group, label, input type]
                    return data;
                }
            },
        ],
        functions: [
            // Fake "path" filter, it returns same value
            {
                name: 'path',
                func: function (path) {
                    if (path === 'app.homepage') {
                        return '/';
                    } else if (path.startsWith('app.')) {
                        return `/${ path.slice(4).replace(/_/g, '-') }`;
                    } else {
                        return path;
                    }
                }
            },
            // Fake "editableImage" filter, it returns default image
            {
                name: 'editableImage',
                func: function (_group, _filter, _stub, defaultImage, _label, _newLabel = null) {
                    return defaultImage;
                }
            },
        ],
    },
};

exports.stylesheets = {
    production: {
        cssnano: {
            // Prevent `--variable: ;` from being removed
            // Used by `adaptive-value` SCSS function
            discardEmpty: false,
        }
    },
};

exports.javascripts = {
    entryList: [
        // JS for webesite, list of JS files which to generate specified in _entries.js, common chunk name is "shared"
        {
            name: '_entries.js',
            shared: 'shared',
        },

        // JS for example pages are in separate entries with separate common chunk to prevent bloating of regular
        // website "shared" chunk
        {
            name: '_entries-example.js',
            shared: 'shared',
            outpuSubFolder: 'example'
        },

        // Browser message in separate entries file to allow exeuction even if other website scripts fail, which
        // will happen in IE11 and older browsers
        {
            name: '_entries-browser-message.js',
            shared: false,
            outpuSubFolder: 'browser-message'
        },
    ],

    // Raw loader, used for importing parallax debug.css file
    webpack: {
        module: {
            rules: [{ test: /\.css$/, use: 'raw-loader' }],
        },
        optimization: require('./config-javascript-chunks'),
    },
};

// Icons
exports.icons = {
    svgmin: [
        {
            // Add "viewBox" to icons to preserve size
            removeViewBox: false
        }
    ]
};

exports.data = {
    // Ignore data files specific for test, ab, uat or prod
    ignore: [
        '*.local.test.js', '*.local.ab.js', '*.local.uat.js', '*.local.prod.js',
        '*.local.test.json', '*.local.ab.json', '*.local.uat.json', '*.local.prod.json',
        'lib/*.*',
    ],
};

exports.clean = {
    patterns: [
    ],
};

exports.env = {
    // How .env file variables should be remapped to TWIG/JS/SCSS variables
    // In SCSS it creates `$env: (key: value)` map where keys are kebab-case (eg. yandex-metrika-id, recaptcha3-site-key)
    // In TWIG variables can be accessed by key (eg. yandexMetrikaId, recaptcha3_site_key)
    // In JS variables can be accessed using process.env.KEY (eg, process.env.yandexMetrikaId, process.env.recaptcha3_site_key)
    // In data files variables can be accessed using process.env.KEY
    map: {
        HOST: 'host',

        // Captcha keys
        GOOGLE_CAPTCHA3_SITE_KEY: 'google_captcha3_site_key',
        GOOGLE_CAPTCHA2_SITE_KEY: 'google_captcha2_site_key',
        YANDEX_SMART_CAPTCHA_CLIENT_KEY: 'yandex_smart_captcha_client_key',
        TURNSTILE_SITE_KEY: 'turnstile_site_key',
        RECAPTCHA_SOURCE: 'recaptcha_source',

        // Analytics keys
        YANDEX_METRIKA: 'yandexMetrikaId',
        GOOGLE_ANALYTICS: 'googleAnalyticsId',
        GOOGLE_TAG_MANAGER_ID: 'googleTagManagerId',
        FACEBOOK_ANALYTICS: 'facebookAnalyticsId',

        // Other keys
        MAPS_SITE_KEY: 'maps_site_key',

        // Front-end features
        FRONTEND_FEATURE_USE_REDUCED_MOTION: 'useReducedMotion',
        FRONTEND_FEATURE_USE_SMOOTH_SCROLL: 'useSmoothScroll',
        FRONTEND_FEATURE_USE_AJAX_PAGE_LOADER: 'useAjaxPageLoader',
    },
};

// Disable size report
exports.sizereport = false;

// Image sizes plugin configuration
exports.imageSizes = require('./config-images-sizes');

exports.plugins = [
    // Additional twig plugins
    require('@videinfra/static-website-builder/plugins/sass'),
    require('@videinfra/static-website-builder/plugins/twig'),
    require('@videinfra/static-website-builder/plugins/twig/symfony-filters'),
    require('@videinfra/static-website-builder/plugins/twig/lodash-filters'),
    require('@videinfra/static-website-builder/plugins/twig/symfony-functions'),

    // Webp image conversion plugin
    require('@videinfra/static-website-builder-images-plugin'),
];
