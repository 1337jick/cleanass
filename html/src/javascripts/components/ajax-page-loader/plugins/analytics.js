/* global ga, ym, yandexMetrikaCounter, ct_replace */

/**
 * After page has loaded trigger analytics
 */
export default {
    install(barba) {
        this.barba = barba;
    },

    init() {
        this.barba.hooks.after(this.after.bind(this));
    },

    after(data) {
        // Google analytics hit
        if (typeof ga === 'function') {
            ga('set', 'page', data.next.url.path);
            ga('send', 'pageview');
        }

        // Google tag manager
        // Google tag manager automatically detects page change, no need call it manually

        // Yandex metrica hit
        if (typeof ym === 'function') {
            ym('hit', data.next.url.path, {
                title: document.title,
                referer: data.current.url.path,
            });
        } else if (typeof yandexMetrikaCounter === 'string' && window[yandexMetrikaCounter] === 'object' && window[yandexMetrikaCounter]) {
            window[yandexMetrikaCounter].hit(data.next.url.path, {
                title: document.title,
                referer: data.current.url.path,
            });
        }

        // CallTouch phone replacer
        // With barba that event is triggered immediately when changing page and the number does not have time to be replaced
        if (typeof ct_replace === 'function') {
            ct_replace();
        } else if (typeof ct === 'function') {
            // Calltouch has DOMContentLoaded event listener
            document.body.dispatchEvent(new CustomEvent('DOMContentLoaded', { bubbles: true }));
        }
    },
};
