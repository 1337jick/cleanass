import $ from 'common/jquery';

import namespace from 'util/namespace';
import enableConditional from 'util/enable-conditional';
import 'util/jquery/destroyed';

/**
 * Component which is enabled / disabled on specific resolutions
 */

export default class ResponsiveComponent {
    static get Defaults() {
        return {
            // Media query for which component is enabled, null if enabled for all resolutions
            // Eg. 'md-up'
            enableMq: null,

            // Enabled for devices with hover support
            enableHover: true,

            // Enabled for devices with touch
            enableTouch: true,

            // Enabled only while in viewport
            enableOnlyInView: false,

            // Enable when there is or isn't a smooth scroll
            enableSmoothScroll: true,
            enableNotSmoothScroll: true,
        };
    }

    constructor($container, opts) {
        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));
        this.$container = $container;
        this.enabled = false;
        this.ns = namespace();

        this.init();

        enableConditional($container, options, {
            enable: this.enable.bind(this),
            disable: this.disable.bind(this),
        });

        // Clean up global events to prevent memory leaks and errors, if pages are dynamically loaded using JS
        // Needed only if attaching listeners to document, window, body or element outside the #ajax-page-loader-wrapper
        // Requires util/jquery/destroyed.js */
        $container.on('destroyed', this.destroy.bind(this));
    }

    /**
     * Initialize component, called once
     *
     * @protected
     */
    init() {}

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {}

    /**
     * Enable component
     *
     * @returns {boolean} True if component was enabled, otherwise false
     */
    enable() {
        if (this.enabled) return;
        this.enabled = true;
        return true;
    }

    /**
     * Disable component
     *
     * @returns {boolean} True if component was disabled, otherwise false
     */
    disable() {
        if (!this.enabled) return;
        this.enabled = false;
        return true;
    }
}
