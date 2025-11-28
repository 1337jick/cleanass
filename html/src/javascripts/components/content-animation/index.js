import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import uniq from 'lodash/uniq';
import debounce from 'lodash/debounce';
import 'util/jquery/find-element';
import detect from 'util/detect';
import responsive from 'util/responsive';

import ResponsiveComponent from 'components/responsive-component';
import PluginController from 'components/content-animation/plugin-controller';
import PluginLinks from 'components/content-animation/plugin-links';
import PluginEvents from 'components/content-animation/plugin-events';
import PluginStack from 'components/content-animation/plugin-stack';
import PluginAnimation from 'components/content-animation/plugin-animation';
import PluginStyles from 'components/content-animation/plugin-styles';
import PluginHeight from 'components/content-animation/plugin-height';
import PluginCounter from 'components/content-animation/plugin-counter';
import PluginScroll from 'components/content-animation/plugin-scroll';
// import PluginSticky from 'components/content-animation/plugin-sticky';

const PLUGINS = {
    controller: PluginController,
    links: PluginLinks,
    events: PluginEvents,
    stack: PluginStack,
    animation: PluginAnimation,
    styles: PluginStyles,
    height: PluginHeight,
    counter: PluginCounter,
    scroll: PluginScroll,
    // sticky: PluginSticky,
};

const CORE_PLUGINS = 'stack styles animation links';

export default class ContentAnimation extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Optional plugins
            plugins: 'controller events',

            // Classname which is added when contentAnimation is initialized and ready
            readyClassName: 'content-animation--ready',

            // List CSS classname
            listSelector: '.content-animation',

            // Item CSS selector
            itemSelector: '[data-content-animation-item]',
            itemData: 'contentAnimationItem',

            // Selector for element which has plugins which will be used to update contentAnimation
            // when one of those plugin items change and vice-versa
            // Plugins supported are: tabs, carousel, contentAnimation
            // By default same element to which this plugin is attached
            controllerSelector: null,

            // jQuery plugins which are handled by PluginController
            controllerPlugins: 'tabs carousel mobileScrollable contentAnimation',

            // Next / Previous link selectors
            nextSelector: '.js-content-animation-next',
            prevSelector: '.js-content-animation-prev',
            linkSelector: '.js-content-animation-link, [aria-controls]',

            // Counter text selector
            counterSelector: '.js-content-animation-counter',

            // Progress for sticky plugin
            stickyProgressSelector: '.js-content-animation-sticky-progress',

            // JS event which to watch on link elements, eg. "click" or "hover"
            linkEvent: 'click',

            // Item which to open when mouse is leaving element, used only when linkEvent is "hover"
            linkHoverDefault: null,

            // Active link classname
            linkActiveClassName: 'is-active',

            // Add / remove aria-hidden attribute from items
            aria: true,

            // Instead of animating height it's fixed to the largest content height
            fixedHeight: false,

            // Animation names
            animations: {
                show: 'textInBottom',
                changeShow: 'textInBottom',
                changeHide: null,
                hide: 'fadeOut',
            },

            // Additional options can be set based on media queries or capabilities, for example:
            // 'md-up': { fixedHeight: true }
            // 'hover': { fixedHeight: true }
            // 'touch': { fixedHeight: true }
            breakpoints: {},
        });
    }

    /**
     * Constructor
     *
     * @param {object} $container Container element
     * @param {object} [options] Options
     */
    constructor($container, options) {
        super($container, options);

        this.open = debounce(this.open.bind(this), 16);
        return this.proxy;
    }

    /**
     * Open item
     *
     * @param {string} id Item id
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     */
    open(id, data) {
        this.callPlugins('beforeOpen', id, data);
        this.callPlugins('open', id, data);
    }

    /**
     * Open item without animation
     *
     * @param {string} id Item id
     */
    swap(id) {
        this.callPlugins('swap', id);
    }

    /**
     * Open item by index
     *
     * @param {number} index Item index
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     */
    openByIndex(index, data) {
        const items = this.callPlugins('getItems');
        if (items[index]) {
            this.open(items[index].id, data);
        } else {
            console.error(`In $.fn.contentAnimation openByIndex(${index}) index out of bounds, there are ${items.length} items in the list.`);
        }
    }

    /**
     * Open item by ID attribute value
     *
     * @param {string} ariaId ARIA Id
     * @param {object} [data] Optional data, eg. { direction: 1 | -1 }
     */
    openByAriaId(ariaId, data) {
        const items = this.callPlugins('getItems');
        const index = this.callPlugins('getIndex', ariaId);

        if (items[index]) {
            this.open(items[index].id, data);
        } else {
            console.error(`In $.fn.contentAnimation openByAriaId(${ariaId}) item doesn't exist in the list.`);
        }
    }

    /**
     * Initialize components
     * Called during constructor
     *
     * @protected
     */
    init() {
        this.plugins = [];

        // We use Proxy to pass all function calls, eg. .open() to the plugins instead of
        // writing separate methods in ContentAnimation
        this.proxy = new Proxy(this, {
            get: this._getter.bind(this),
        });

        // List element
        this.$list = this.$container.findElement(this.options.listSelector) || this.$container;

        this.initPlugins();
    }

    /**
     * Getter for proxy
     *
     * @param {object} target Target object
     * @param {string} prop Property
     * @returns {any}
     * @protected
     */
    _getter(target, prop) {
        if (prop in target) {
            return target[prop];
        } else {
            // When calling .next(), .prev(), etc. call plugins
            return this.callPlugins.bind(this, prop);
        }
    }

    /**
     * Callback when component is enabled
     */
    enable() {
        if (super.enable()) {
            $(window).on(`resize.${this.ns}`, debounce(this._handleResize.bind(this), 60));
            this.resolveOptions(true);
            this.callPlugins('enable');
        }
    }

    disable() {
        if (super.disable()) {
            $(window).off(`resize.${this.ns}`);
            this.callPlugins('disable');
        }
    }

    /**
     * Plugins
     * ------------------------------------------------------------------------
     */

    /**
     * Initialize plugins
     *
     * @protected
     */
    initPlugins() {
        const pluginList = uniq((CORE_PLUGINS + ' ' + this.options.plugins).split(' '));
        const plugins = [];
        const proxy = this.proxy;

        for (let i = 0; i < pluginList.length; i++) {
            if (pluginList[i] in PLUGINS) {
                const plugin = new PLUGINS[pluginList[i]](proxy);
                if (plugin) {
                    plugins.push(plugin);
                }
            }
        }

        this.plugins = plugins;
        this.callPlugins('init');
    }

    /**
     * Call a function on all plugins
     *
     * @param {string} fn Function name
     * @param {array} args Arguments
     * @returns {any} Return value
     * @protected
     */
    callPlugins(fn, ...args) {
        let retValue;

        this.plugins.forEach((plugin) => {
            if (typeof plugin[fn] === 'function') {
                const value = plugin[fn].apply(plugin, args);
                if (typeof value !== 'undefined') {
                    retValue = value;
                }
            }
        });

        return retValue;
    }

    /**
     * Handle resize
     * @protected
     */
    _handleResize () {
        this.resolveOptions(false);
        this.callPlugins('onResize');
    }

    /**
     * Options
     * ------------------------------------------------------------------------
     */

    /**
     * Apply to options object 'breakpoints'
     *
     * @param {boolean} skipEvent Don't trigger plugin events
     * @protected
     */
    resolveOptions(skipEvent = false) {
        const originalOptions = this.originalOptions || (this.originalOptions = this.options);
        const prevOptions = this.options;
        const breakpoints = originalOptions.breakpoints;
        const options = (this.options = $.extend({}, originalOptions));

        for (let query in breakpoints) {
            if ((query === 'touch' && !detect.hasHoverSupport()) || (query === 'hover' && detect.hasHoverSupport()) || responsive.matches(query)) {
                $.extend(options, breakpoints[query]);
            }
        }

        if (!skipEvent) {
            // Find unique keys
            const optionsKeys = uniq(Object.keys(prevOptions).concat(Object.keys(options)));
            const changedKeys = [];

            // Compare values
            for (let i = 0; i < optionsKeys.length; i++) {
                const key = optionsKeys[i];
                if (prevOptions[key] !== options[key]) {
                    changedKeys.push(key);
                }
            }

            if (changedKeys.length) {
                this.callPlugins('onOptionsChange', changedKeys);
            }
        }
    }
}

$.fn.contentAnimation = createPlugin(ContentAnimation);
