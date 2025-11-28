/**
 * Content exported from this file is avaiable in the templates as variables
 * Simulates what is returned by symfony, note that we don't have actual route, locale, etc.
 */
module.exports = {
    // Symfony simulation
    'app': {
        // global.production variable comes from @videinfra/static-website-builder
        'environment': global.production ? 'prod' : 'dev',
        'debug': false,

        'request': {
            'content': null,
            'languages': null,
            'charsets': null,
            'encodings': null,
            'acceptableContentTypes': null,
            'pathInfo': '/',
            'requestUri': '/',
            'baseUrl': '',
            'basePath': null,
            'method': 'GET',
            'format': null,
            'locale': 'en',
            'defaultLocale': 'en',

            'attributes': symfonyRequestProperty({
                '_locale': 'en',
                '_route': 'app.homepage',
                '_route_params': {
                    '_locale': 'en',
                },
            }),
            'query': symfonyRequestProperty(),
            'server': symfonyRequestProperty(),
            'files': symfonyRequestProperty(),
            'cookies': symfonyRequestProperty(),
            'headers': symfonyRequestProperty(),

            'get': function () { return null; },
        },
    }
};

function symfonyRequestProperty (values) {
    values = values || {};
    return {
        all: values,
        get: function (name) {
            return name in values ? values[name] : null;
        },
        has: function (name) {
            return !!(name in values);
        },
    };
}
