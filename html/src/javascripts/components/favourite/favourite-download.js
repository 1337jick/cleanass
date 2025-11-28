import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import omit from 'lodash/omit';

import ProtectedLink from 'components/protected-link';
import manager from 'components/favourite/manager';

/**
 * When user clicks to download favourites. request is sent to server
 * with list of favourite item IDs and backend returns URL for PDF
 */
class FavouriteDownload extends ProtectedLink {
    static get Defaults() {
        return $.extend({}, ProtectedLink.Defaults, {
            // Modes are 'captcha' and 'post'
            mode: 'post',

            // Classname which is added/removed from container when there are no favourited items
            inactiveClass: '',

            // Classname which is added/removed from wrapper element when there are no favourited items
            wrapperInactiveClass: '',

            // CSS selector for wrapper element
            wrapperSelector: '.js-favourite-download-wrapper',

            // Don't cache link, send request each time
            cache: false,
        });
    }

    constructor($container, opts) {
        super($container, opts);
        this.$wrapper = $container.closest(this.options.wrapperSelector);

        manager.add(this);
        this.$container.on('destroyed', this.destroy.bind(this));
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        manager.remove(this);
    }

    /**
     * Update UI
     */
    update() {
        const { inactiveClass, wrapperInactiveClass } = this.options;
        const state = manager.getCount() > 0;

        // Toggle styles
        if (inactiveClass) {
            this.$container.toggleClass(inactiveClass, !state);
        }
        if (wrapperInactiveClass) {
            this.$wrapper.toggleClass(wrapperInactiveClass, !state);
        }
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
            // Only send rquest if there are favourited items
            if (manager.getCount()) {
                super.post(event);
            } else {
                event.preventDefault();
            }
        }
    }

    /**
     * Returns data which will be sent in POST request
     *
     * @returns {object} Data for POST request
     * @protected
     */
    getPostData() {
        // Use data-projected-link-...="" attributes for data
        const data = omit(this.options, ['mode', 'url', 'inactiveClass', 'wrapperInactiveClass', 'wrapperSelector']);
        data.ids = manager.getAll();

        return data;
    }
}

$.fn.favouriteDownload = createPlugin(FavouriteDownload);
