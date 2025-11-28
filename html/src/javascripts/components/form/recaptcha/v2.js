import $ from 'common/jquery';

let recaptchaScriptInserted = false;

// Expose load callback
const recaptchaReady = new Promise((resolve) => {
    window.recaptchaLoadCallback = function () {
        resolve(window.grecaptcha);
    };
});

/*
 * Loads recaptcha script and returns a promise which resolves when
 * script is loaded
 */
function loadRecaptcha($form) {
    // Make sure we load only once script
    if (recaptchaScriptInserted === false) {
        // Optional nonce for Content Security Policy
        const nonce = $form.data('recaptchaNonce');

        recaptchaScriptInserted = true;
        $(`<script src="https://www.google.com/recaptcha/api.js?onload=recaptchaLoadCallback&render=explicit" ${nonce ? `nonce="${encodeURIComponent(nonce)}"` : ''} async defer></script>`).appendTo('body');
    }
    return recaptchaReady;
}

/*
 * Initialize recaptcha widget and returns a promise with widget
 * as resolve value
 */
function initWidget($form, completedCallback) {
    let widgetPromise = $form.data('recaptchaWidget');

    // Make sure we are not creating more than 1 widget
    if (!widgetPromise) {
        widgetPromise = new Promise((resolve) => {
            loadRecaptcha($form).then((grecaptcha) => {
                const $recaptcha = $('<div />').appendTo($form);
                const key = $form.data('recaptcha2Key');

                if (!key) {
                    console.warn('Google recaptcha V2 site key is not set');
                }

                // Explicitly render captcha because we have ajax page
                // loader and captcha script won't be reloaded and called
                // again on repeated page load
                const widget = grecaptcha.render($recaptcha.get(0), {
                    sitekey: key,
                    size: 'invisible',
                    callback: function () {
                        // User completed captcha
                        completedCallback();
                    },
                });

                resolve(widget);
            });
        });

        $form.data('recaptchaWidget', widgetPromise);
    }

    return widgetPromise;
}

export function validateV2($form) {
    return new Promise((resolve) => {
        loadRecaptcha($form).then((grecaptcha) => {
            initWidget($form, resolve).then((widget) => {
                grecaptcha.reset(widget);
                grecaptcha.execute(widget);
            });
        });
    });
}
