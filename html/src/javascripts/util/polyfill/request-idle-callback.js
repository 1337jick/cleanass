/**
 * window.requestIdleCallback()
 * version 0.0.0
 * Browser Compatibility:
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/requestIdleCallback#browser_compatibility
 * @license MIT
 * @see https://github.com/behnammodi/polyfill/blob/master/window.polyfill.js
 */
if (!window.requestIdleCallback) {
    window.requestIdleCallback = function (callback, options) {
        options = options || {};
        const relaxation = 1;
        const timeout = options.timeout || relaxation;
        const start = performance.now();
        return setTimeout(function () {
            callback({
                get didTimeout() {
                    return options.timeout ? false : performance.now() - start - relaxation > timeout;
                },
                timeRemaining: function () {
                    return Math.max(0, relaxation + (performance.now() - start));
                },
            });
        }, relaxation);
    };
}

/**
 * window.cancelIdleCallback()
 * version 0.0.0
 * Browser Compatibility:
 * https://developer.mozilla.org/en-US/docs/Web/API/Window/cancelIdleCallback#browser_compatibility
 * @license MIT
 * @see https://github.com/behnammodi/polyfill/blob/master/window.polyfill.js
 */
if (!window.cancelIdleCallback) {
    window.cancelIdleCallback = function (id) {
        clearTimeout(id);
    };
}
