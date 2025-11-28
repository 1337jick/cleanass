import $ from 'common/jquery';
import base from './base';

export default base.extend({
    name: 'fade',

    /**
     * Show all above the fold images
     *
     * @param {object} data Data
     */
    showAboveTheFoldImages(data) {
        const $lazy = $(data.next.container).find('[data-plugin~="lazy"]');
        const $images = $lazy.filter('picture, img');

        $images
            // Find only above-the-fold images
            .filter(function () {
                const rect = this.getBoundingClientRect();
                const isVisible = rect.top < window.innerHeight && rect.top + rect.height > 0 && rect.left < window.innerWidth && rect.left + rect.width > 0;
                return isVisible;
            })
            // Show them immediatelly
            .lazy('show');
    },

    /**
     * Initialize above the fold plugins
     *
     * @param {object} data Data
     */
    initializeAboveTheFoldPlugins(data) {
        // Find only above-the-fold elements and initialize JS plugins immediatelly
        const $plugins = $(data.next.container).find('[data-plugin]');
        $plugins
            .filter(function () {
                const rect = this.getBoundingClientRect();
                const isVisible = rect.top < window.innerHeight && rect.top + rect.height > 0 && rect.left < window.innerWidth && rect.left + rect.width > 0;
                return isVisible;
            })
            .app();
    },

    enter(data) {
        base.enter.call(this, data);

        this.showAboveTheFoldImages(data);

        // Set new scrollable, needed by multiple plugins, eg. parallax
        this.afterUpdateScrollable(data);

        this.initializeAboveTheFoldPlugins(data);

        // Make sure it's not visible to user before animation starts
        $(data.next.container).addClass('is-invisible');

        return this.showNextContent(data);
    },

    /**
     * Animate next content in
     *
     * @param {object} data Data
     * @returns {Promise} Promise
     */
    showNextContent(data) {
        return new Promise((resolve) => {
            $(data.next.container).transition('fade-in', resolve);
        });
    },
});
