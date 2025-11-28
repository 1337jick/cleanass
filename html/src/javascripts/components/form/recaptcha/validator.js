import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import each from 'lodash/each';
import filter from 'lodash/filter';

/**
 * Returns a list of plugin names which has 'addCustomValidator' and 'addCustomResponseHandler' methods
 *
 * @param {object} $element Element
 * @returns {Array} List of plugin names
 */
function getFormPluginInstances($element) {
    return filter($.app.getPlugins($element), (plugin) => {
        if ($.app.hasPluginDefined($element, plugin)) {
            const instance = $element[plugin]('instance');

            if (instance && 'addCustomValidator' in instance && 'addCustomResponseHandler' in instance) {
                return true;
            }
        }

        return false;
    });
}

/**
 * Load JS for Google Recaptcha V2
 * @returns {Promise}
 */
function loadV2() {
    return import('components/form/recaptcha/v2');
}

/**
 * Load JS for Google Recaptcha V3
 * @returns {Promise}
 */
function loadV3() {
    return import('components/form/recaptcha/v3');
}

/**
 * Load JS for Yandex Recaptcha
 * @returns {Promise}
 */
function loadYandex() {
    return import('components/form/recaptcha/yandex');
}

/**
 * Load JS for Cloudflare Recaptcha
 * @returns {Promise}
 */
function loadCloudflare() {
    return import('components/form/recaptcha/cloudflare');
}

/**
 * Plugin which adds recaptcha validation to form
 *
 * @example
 *     <form
 *         data-plugin="ajaxForm recaptcha"
 *         data-recaptcha2-key="...public key for V2..."
 *         data-recaptcha3-key="...public key for V3..."
 *
 *         data-recaptcha-nonce="...optional nonce for Content Security Policy..."
 *      >
 */
$.fn.recaptcha = createPlugin(function ($form) {
    let version = '';
    const type = $form.data('recaptchaType');

    if ((type === 'cloudflare' || type === 'turnstile') && $form.data('recaptchaCloudflareKey')) {
        version = 'cloudflare';

        // Init Cloudflare captcha
        loadCloudflare().then(({ initCloudflare }) => {
            initCloudflare($form);
        });
    } else if (type === 'yandex' && $form.data('recaptchaYandexKey')) {
        version = 'yandex';

        // Init Yandex captcha
        loadYandex().then(({ initYandex }) => {
            initYandex($form);
        });
    } else if (type === 'google' && $form.data('recaptcha3Key')) {
        version = 'v3';

        // Init V3 captcha
        loadV3().then(({ initV3 }) => {
            initV3($form);
        });
    } else if (type === 'google' && $form.data('recaptcha2Key')) {
        // Fallback for V2
        version = 'v2';
    } else {
        console.warn('Recaptcha key is not set');
        return;
    }

    requestAnimationFrame(() => {
        each(getFormPluginInstances($form), (plugin) => {
            $form[plugin]('addCustomValidator', () => {
                // After form inputs has been sucessfully validated, custom
                // validation is performed, here we do check for captcha
                if (version === 'cloudflare') {
                    return loadCloudflare().then(({ validateCloudflare }) => {
                        return validateCloudflare($form);
                    });
                } else if (version === 'yandex') {
                    return loadYandex().then(({ validateYandex }) => {
                        return validateYandex($form);
                    });
                } else if (version === 'v3') {
                    return loadV3().then(({ validateV3 }) => {
                        return validateV3($form);
                    });
                } else if (version === 'v2') {
                    return loadV2().then(({ validateV2 }) => {
                        return validateV2($form);
                    });
                }
            });

            // Custom server response handler
            $form[plugin]('addCustomResponseHandler', (_request, response) => {
                // Recaptcha V3 failed
                if (response.recaptcha3 === false && version === 'v3') {
                    version = 'v2';

                    // Remove it
                    loadV3().then(({ removeV3 }) => {
                        removeV3($form);

                        // Resubmit form triggering Recaptcha V2
                        $form.submit();
                    });
                }
            });
        });
    });
});
