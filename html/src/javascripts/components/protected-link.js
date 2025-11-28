import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import namespace from 'util/namespace';
import omit from 'lodash/omit';

import { initV3, validateV3 } from 'components/form/recaptcha/v3';

/**
 * Link to the file which is protected by invisible captcha
 * When user clicks the link captcha validation is performed
 */
export default class ProtectedLink {
    static get Defaults() {
        return {
            // Modes are 'captcha' and 'post'
            mode: 'captcha',

            // post mode ajax URL
            url: '',

            // post mode cache received link
            cache: true,
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.ns = namespace();

        if (this.options.mode === 'catpcha') {
            $container.on(`click.${this.ns} returnkey.${this.ns}`, this.validate.bind(this));
            initV3($container);
        } else {
            $container.on(`click.${this.ns} returnkey.${this.ns}`, this.post.bind(this));
        }
    }

    /**
     * Validate recaptcha
     * validateV3 will add recaptcha token to the link href
     * Use when mode is 'captcha'
     *
     * @param {object} event Event
     * @protected
     */
    validate(event) {
        event.preventDefault();

        validateV3(this.$container).then(() => {
            // Recaptcha validated successfully and validateV3 added token
            // to the link URL
            this.$container.off(`click.${this.ns} returnkey.${this.ns}`);
            this.$container.get(0).click();
        });
    }

    /**
     * Send post request to receive URL
     * Use when mode is 'post'
     *
     * @param {object} event Event
     * @protected
     */
    post(event) {
        // Only if native event, needed to prevent loop
        if (event.originalEvent.isTrusted) {
            event.preventDefault();

            $.ajax({
                url: this.options.url,
                method: 'POST',
                dataType: 'json',
                data: this.getPostData(),
            }).then((response) => {
                if (response && response.status && response.data) {
                    // Change link "href" and click it again
                    if (this.options.cache) {
                        this.$container.off(`click.${this.ns} returnkey.${this.ns}`);
                    }

                    this.$container.attr('href', response.data);
                    this.$container.get(0).click();
                }
            });
        }
    }

    /**
     * Returns data which will be sent in POST request
     *
     * @returns {object} Data for POST request
     * @protected
     */
    getPostData () {
        // Use data-projected-link-...="" attributes for data
        return omit(this.options, ['mode', 'url']);
    }
}

$.fn.protectedLink = createPlugin(ProtectedLink);
