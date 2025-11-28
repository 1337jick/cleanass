/* global grecaptcha */
import $ from 'common/jquery';
import 'util/jquery/inview';

function setFormToken($form, token) {
    if ($form.is('a')) {
        // Link
        let href = $form.attr('href');

        if (href) {
            href = href.replace(/[?&]g-recaptcha-token=[^&]+/, '');
            href = href + (href.includes('?') ? '&' : '?') + 'g-recaptcha-token=' + token;
            $form.attr('href', href);
        }
    } else {
        // Form
        let $input = $form.find('input[name="g-recaptcha-token"]');

        if (!$input.length) {
            $input = $('<input type="hidden" name="g-recaptcha-token" />').appendTo($form);
        }

        $input.val(token);
    }
}

export function initV3($form) {
    if (typeof grecaptcha == 'undefined') {
        // When form becomes visible load recaptcha script
        $form.inview({
            destroyOnEnter: true,
            enter: () => {
                loadV3($form);
            },
        });
    }
}

function loadV3($form) {
    if (typeof grecaptcha == 'undefined') {
        // Optional nonce for Content Security Policy
        const nonce = $form.data('recaptchaNonce');
        const key = $form.data('recaptcha3Key');

        $(`<script src="https://www.google.com/recaptcha/api.js?render=${key}" ${nonce ? `nonce="${encodeURIComponent(nonce)}"` : ''} async>`).appendTo('body');
    }
}

export function waitForV3() {
    return new Promise((resolve) => {
        const intervalHandle = setInterval(() => {
            if (typeof grecaptcha != 'undefined') {
                clearInterval(intervalHandle);
                resolve();
            }
        }, 60);
    });
}

export function removeV3($form) {
    $form.find('input[name="g-recaptcha-token"]').remove();
}

export function validateV3($form) {
    return new Promise((resolve, reject) => {
        const key = $form.data('recaptcha3Key');

        if (!key) {
            console.warn('Google recaptcha V3 site key is not set');
        }

        if (typeof grecaptcha !== 'undefined') {
            grecaptcha.ready(() => {
                grecaptcha
                    .execute(key, { action: 'form' })
                    .then((token) => {
                        setFormToken($form, token);
                        resolve();
                    })
                    .catch((err) => {
                        // eslint-disable-next-line
                        console.log(`Google recaptcha execute failed, make sure key "${key}" is registered for the domain "${document.location.host}"`);
                        console.error(err);
                        reject(err);
                    });
            });
        } else {
            loadV3($form);
            waitForV3().then(() => {
                validateV3($form).then(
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
