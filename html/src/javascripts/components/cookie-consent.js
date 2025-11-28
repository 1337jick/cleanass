/* global gtag, fbq */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import cookie from 'util/cookie';
const COOKIE_NAME = 'cookieConsentStatus';

/**
 * Cookie consent popoup
 *
 * If user either accepts or declines cookies then 'cookieConsentStatus' cookie is set with
 * either '1' or '0' value
 *
 * If user accepts cookies then all JS scripts with type="text/wait-cookie-consent" are executed
 *
 * While cookie consent message is visible to the document is added "with-cookie-consent" classname
 */
class CookieConsent {
    static get Defaults() {
        return {};
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;

        $container.on('click', '.js-cookie-consent-accept', this.accept.bind(this));
        $container.on('click', '.js-cookie-consent-decline', this.decline.bind(this));

        if (parseInt(cookie.get(COOKIE_NAME)) === 1) {
            this.hide();
            this.showContent();
            this.setAnalyticsConsent(true);
        } else if (parseInt(cookie.get(COOKIE_NAME)) === 0) {
            this.hide();
            this.setAnalyticsConsent(false);
        }
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        this.$container = null;
    }

    /**
     * Accept cookie consent
     */
    accept() {
        cookie.set(COOKIE_NAME, '1', 356);
        this.hide();
        this.showContent();
        this.setAnalyticsConsent(true);
    }

    /**
     * Decline cookie consent
     */
    decline() {
        cookie.set(COOKIE_NAME, '0', 356);
        this.hide();
        this.setAnalyticsConsent(false);
    }

    /**
     * Hide cookie consent message
     */
    hide() {
        this.$container.remove();
        $('html').removeClass('with-cookie-consent');
        this.destroy();
    }

    /**
     * Show content which needs to be visible only when cookie consent is received
     *
     * @protected
     */
    showContent() {
        // Show content
        $('.js-wait-cookie-consent').removeClass('is-hidden');

        // Execute all cookie related JS
        $('script[type="text/wait-cookie-consent"]').each((index, script) => {
            if ($(script).data('wait') === 'idle') {
                setTimeout(this.enableScript.bind(this, script), 3000);
            } else {
                this.enableScript(script);
            }
        });
    }

    /**
     * Enable script element
     *
     * @param {HTMLElement} script
     * @protected
     */
    enableScript(script) {
        const clone = document.createElement('script');
        const attributes = script.getAttributeNames();

        for (let i = 0; i < attributes.length; i++) {
            const attrName = attributes[i];

            if (attrName === 'data-src' || attrName === 'data-async' || attrName === 'data-defer') {
                clone.setAttribute(attrName.replace('data-', ''), script.getAttribute(attrName));
            } else if (attrName !== 'type') {
                clone.setAttribute(attrName, script.getAttribute(attrName));
            }
        }

        clone.textContent = script.textContent;
        document.body.appendChild(clone);
    }

    /**
     * Set / send analytics script consent
     *
     * @param {boolean} granted Consent is granted
     * @protected
     */
    setAnalyticsConsent (granted) {
        // Send facebook pixel consent
        if (typeof fbq === 'function') {
            fbq('consent', granted ? 'grant' : 'revoke');
        }

        // Send to GTM consent
        if (typeof gtag === 'function') {
            gtag('consent', 'update', {
                ad_user_data: granted ? 'granted' : 'denied',
                ad_personalization: granted ? 'granted' : 'denied',
                ad_storage: granted ? 'granted' : 'denied',
                analytics_storage: granted ? 'granted' : 'denied',
            });
        }
    }
}

$.fn.cookieConsent = createPlugin(CookieConsent);
