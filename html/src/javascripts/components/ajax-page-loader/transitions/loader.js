import $ from 'common/jquery';
import find from 'lodash/find';
import base from './base';

// Use static preloader
import 'components/preloader/preloader';

// To use prelaoder with lottie animation you only need to uncomment following line
// and change preloader plugin to `data-plugin="preloaderLottie"`
// import 'components/preloader/preloader-lottie';

/*
 * Preloader resonsible for finding element, calling correct plugin
 */
const PRELOADER = {};

PRELOADER.default = {
    // CSS selector to find preloader element
    selector: '.js-preloader-transition',

    /**
     * Call preloader plugin with argument
     *
     * @param {string} argA First argument, usually function name
     * @param {string} [argB] second argument, usually function argument
     */
    call(argA, argB) {
        const $element = this.getElement();
        const plugin = this.getPlugin();

        if (plugin && $element[plugin]) {
            $element[plugin](argA, argB);
        }
    },

    /**
     * Initialize preloader
     */
    init() {
        this.call({ autoPreload: false, autoHide: false, reveal: false });
    },

    /**
     * Returns preloader plugin name
     *
     * @returns {string} Plugin name which is used for this preloader
     */
    getPlugin() {
        // Try to guess plugin, will look for plugin which has 'preloader' in it's name
        // if not found will return first plugin from `data-plugin="..."` attribute
        const plugins = $.app.getPlugins(this.getElement());
        const plugin = find(plugins, (plugin) => plugin.indexOf('preloader') !== -1);
        return plugin || plugins[0];
    },

    /**
     * Returns preloader element, if it doesn't exist then creates it
     *
     * @returns {object} Preloader element
     */
    getElement() {
        let $preloader = $(this.selector).not(`.modal ${this.selector}`);

        if (!$preloader.length) {
            const className = this.selector
                .replace(/\[.*?\]/g, '') // Remove everything between [...]
                .replace(/\(.*?\)/g, '') // Remove everything between (...)
                .replace(/#[a-z0-9-_]+/g, ' ') // Remove ID
                .replace(/\./g, ' ') // Replace dot with an empty space
                .trim();

            $preloader = $(`<div class="${className} preloader"><div class="preloader__content"></div></div>`).appendTo('body');
        }

        return $preloader;
    },

    /**
     * Extend this preloader to create a new one
     *
     * @param {object} source Properties
     */
    extend(source) {
        return Object.assign({}, this, source);
    },
};

// Custom preloader example
/*
PRELOADER.custom = PRELOADER.default.extend({
    selector: '.js-preloader-custom',
});
*/

/*
 * Transition between the pages using screen overlay / loader
 */
export default base.extend({
    name: 'loader',

    /**
     * Show overlay
     *
     * @param {object} data Data
     */
    leave(data) {
        base.leave.call(this, data);

        return new Promise((resolve) => {
            const preloader = this._getPreloader(data);

            // Continue to "afterLeave" when preloader has finished opening animation
            preloader.getElement().on('opened.preloader', resolve);
            preloader.init();
            preloader.call('show');
        });
    },

    /**
     * Start preloading
     *
     * @param {object} data Data
     */
    beforeEnter(data) {
        base.beforeEnter.call(this, data);

        const preloader = this._getPreloader(data);

        // Change preloader content element which will be preloaded
        // This triggers "setOptions" in Preloader class if it exists
        // which sets in Preloader `this.options.content` property
        preloader.call({ content: data.next.container });

        return new Promise((resolve) => {
            const preloader = this._getPreloader(data);

            // Continue to "enter" when preloader completes
            preloader.getElement().one('complete.preloader', resolve);
            preloader.call('preload');
        });
    },

    /**
     * Preloading done, hide overlay
     *
     * @param {object} data Data
     */
    enter(data) {
        base.enter.call(this, data);

        return new Promise((resolve) => {
            // Start preloader "hide" animation
            const preloader = this._getPreloader(data);
            preloader.call('hide');

            // When promise is resolved "after" lifecycle method is called
            // and in components/ajax-page-loader/plugins/js-plugins.js in "after" JS
            // plugins are initiaized
            resolve();
        });
    },

    /**
     * Returns preloader instance
     *
     * @param {object} data Data
     * @returns {object} Lodaer element
     * @protected
     */
    // eslint-disable-next-line no-unused-vars
    _getPreloader(data) {
        // This allows to use different element depending on for example page URL
        // For example change "selector" if data.next.url.path === '/'
        return PRELOADER.default;
    },
});
