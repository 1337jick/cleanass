/* global smartCaptcha */
import $ from 'common/jquery';
import 'util/jquery/inview';

export function initYandex ($form) {
    if (typeof smartCaptcha == 'undefined') {
        // When form becomes visible load recaptcha script
        $form.inview({
            'destroyOnEnter': true,
            'enter': () => {
                loadYandex($form);
            },
        });
    }
}

function loadYandex () {
    if (typeof smartCaptcha == 'undefined') {
        $('<script src="https://smartcaptcha.yandexcloud.net/captcha.js" async></script>').appendTo('body');
    }
}

export function waitForYandex () {
    return new Promise((resolve) => {
        const intervalHandle = setInterval(() => {
            if (typeof smartCaptcha != 'undefined') {
                clearInterval(intervalHandle);
                resolve();
            }
        }, 60);
    });
}

function renderYandexRecaptcha($form) {
    if ($form.data('recaptchaYandexWidgetId') === undefined) {
        const key = $form.data('recaptchaYandexKey');
        const $element = $('<div></div>').prependTo($form);

        const widgetId = smartCaptcha.render($element.get(0), {
            sitekey: key,
            hl: document.documentElement.lang,
            invisible: true,
            hideShield: true,

            // For testing we can enable to always show challenge
            // test: true,
        });

        $form.data('recaptchaYandexWidgetId', widgetId);
        return widgetId;
    } else {
        const widgetId = $form.data('recaptchaYandexWidgetId');
        return widgetId;
    }
}

export function validateYandex($form) {
    return new Promise((resolve, reject) => {
        const key = $form.data('recaptchaYandexKey');

        if (!key) {
            console.warn('Yandex recaptcha site key is not set');
        }

    if (typeof smartCaptcha !== 'undefined') {
            const widgetId = renderYandexRecaptcha($form);
            const onsuccess = () => {
                unsubscribe.forEach((fn) => fn());
                resolve();
            };
            const onerror = () => {
                unsubscribe.forEach((fn) => fn());
                reject();
            };

            const unsubscribe = [
                smartCaptcha.subscribe(widgetId, 'success', onsuccess),
                smartCaptcha.subscribe(widgetId, 'javascript-error', onerror),
                smartCaptcha.subscribe(widgetId, 'network-error', onerror),
                smartCaptcha.subscribe(widgetId, 'token-expired', onerror),
                smartCaptcha.subscribe(widgetId, 'challenge-hidden', onerror),
            ];

            smartCaptcha.reset(widgetId);
            smartCaptcha.execute(widgetId);
        } else {
            loadYandex($form);
            waitForYandex().then(() => {
                validateYandex($form).then(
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
