/* global turnstile */
import $ from 'common/jquery';
import 'util/jquery/inview';

let recaptchaSuccessCallback = null;
let recaptchaErrorCallback = null;

export function initCloudflare ($form) {
    if (typeof turnstile == 'undefined') {
        // When form becomes visible load recaptcha script
        $form.inview({
            'destroyOnEnter': true,
            'enter': () => {
                loadCloudflare($form);
            },
        });
    }
}

function loadCloudflare () {
    if (typeof turnstile == 'undefined') {
        $('<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>').appendTo('body');
    }
}

export function waitForCloudflare () {
    return new Promise((resolve) => {
        const intervalHandle = setInterval(() => {
            if (typeof turnstile != 'undefined') {
                clearInterval(intervalHandle);
                resolve();
            }
        }, 60);
    });
}

function renderCloudflareRecaptcha($form, successCallback, errorCallback) {
    // Save globally because we need to call them on success and error, but
    // widget is created only once
    recaptchaSuccessCallback = successCallback;
    recaptchaErrorCallback = errorCallback;

    if ($form.data('recaptchaCloudflareWidget') === undefined) {
        const key = $form.data('recaptchaCloudflareKey');
        const $element = $('<div></div>').prependTo($form).hide();

        // Explicitly render captcha because we have ajax page
        // loader and captcha script won't be reloaded and called
        // again on repeated page load
        const widget = turnstile.render($element.get(0), {
            sitekey: key,
            execution: 'execute', // Don't auto-execute
            callback: function () {
                // User completed captcha
                if (recaptchaSuccessCallback) {
                    recaptchaSuccessCallback();
                }
                recaptchaSuccessCallback = null;
                recaptchaErrorCallback = null;
            },
            'error-callback': function (err) {
                // Recaptcha error
                // eslint-disable-next-line
                console.log(`Cloudflare recaptcha execute failed, make sure key "${key}" is registered for the domain "${document.location.host}"`);
                console.error(err);

                if (recaptchaErrorCallback) {
                    recaptchaErrorCallback();
                }
                recaptchaSuccessCallback = null;
                recaptchaErrorCallback = null;
            },
        });

        $form.data('recaptchaCloudflareWidget', widget);
        return widget;
    } else {
        const widget = $form.data('recaptchaCloudflareWidget');
        return widget;
    }
}

export function validateCloudflare($form) {
    return new Promise((resolve, reject) => {
        const key = $form.data('recaptchaCloudflareKey');

        if (!key) {
            console.warn('Cloudflare recaptcha site key is not set');
        }

        if (typeof turnstile !== 'undefined') {
            const widget = renderCloudflareRecaptcha($form, resolve, reject);

            turnstile.reset(widget);
            turnstile.execute(widget);
        } else {
            loadCloudflare($form);
            waitForCloudflare().then(() => {
                validateCloudflare($form).then(
                    (result) => {
                        resolve(result);
                    },
                    (err) => {
                        reject(err);
                    },
                );
            });
        }
    });
}
