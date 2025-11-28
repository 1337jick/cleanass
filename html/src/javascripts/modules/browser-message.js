/**
 * Because this file doesn't go through build process minification needs to be done manually
 * !!!IMPORTANT After changing this file minify it and save in "browser-message.min.js"
 */
(function () {
    var html = document.documentElement;

    /**
     * Check if browser is outdated
     * @returns {boolean} True if browser is outdated, otherwise false
     */
    function isOutdated () {
        var featureDetection = [
            // Promise
            window.Promise !== undefined && window.Promise !== null && Object.prototype.toString.call(window.Promise.resolve()) === '[object Promise]',

            // CSS Variables
            window.CSS && typeof window.CSS.supports === 'function' && CSS.supports('color', 'var(--fake-var)'),

            // Observers
            typeof window.IntersectionObserver === 'function',
            typeof window.ResizeObserver === 'function',

            // WebGL
            // !!window.WebGLRenderingContext,
        ];

        for (var i = 0; i < featureDetection.length; i++) {
            if (!featureDetection[i]) return true;
        }

        return false;
    }

    /**
     * Show be shown only if there's no cookie yet
     * @returns {boolean} True if message should be shown, otherwise false
     */
    function shouldShow () {
        return document.cookie.indexOf('browserMessageStatus=1') === -1;
    }

    /**
     * Load browser message template
     */
    function load (callback) {
        var element = document.querySelector('.browser-message');
        if (element) {
            callback(element);
        } else {
            // Inject CSS
            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = '/assets/stylesheets/browser-message.css';
            document.body.appendChild(link);

            // Load HTML
            var request = new XMLHttpRequest();

            request.open('GET', '/browser-message', true);
            request.onreadystatechange = function () {
                if (request.readyState === XMLHttpRequest.DONE) {
                    if (request.status === 0 || (request.status >= 200 && request.status < 400)) {
                        // Inject HTML
                        var fragment = document.createElement('div');
                        fragment.innerHTML = request.responseText;

                        var element = fragment.querySelector('.browser-message');
                        if (element) {
                            document.body.appendChild(element);
                            callback(element);
                        }
                    }
                }
            };
            request.send();
        }
    }

    /**
     * Check if current OS is iOS
     */
    function isIOS() {
        return (/iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    }

    /**
     * Check if current OS is Android
     */
    function isAndroid() {
        return navigator.userAgent.toLowerCase().indexOf('android') > -1;
    }

    /**
     * Show message
     */
    function showMessage () {
        load(function (element) {
            html.className += ' with-browser-message is-ready';

            /* Browser detection */
            if (isIOS()) {
                element.className += ' is-ios';
            } else if (isAndroid()) {
                element.className += ' is-android';
            }

            /* Clicking on close button will close the message */
            var closeBtn = element.querySelectorAll('.js-browser-message-close');
            for (var i = 0; i < closeBtn.length; i++) {
                closeBtn[i].addEventListener('click', function() {
                    document.cookie = 'browserMessageStatus=1; path=/';
                    element.style.display = 'none';
                    html.className = html.className.replace('with-browser-message', '');
                }, false);
            }
        });
    }

    window.onerror = function (err) {
        /* Error occured in one of the scripts, syntax error means that browser doesn't support one of the features */
        if (err && err.indexOf('SyntaxError') !== -1) {
            showMessage();
        }
    };

    window.addEventListener('load', function () {
        /* Remove error handler to prevent unkown errors from triggering browser message */
        window.onerror = null;
    }, false);

    if (isOutdated() && shouldShow()) {
        showMessage();
    }
})();
