import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

// import 'util/jquery/destroyed';
// import namespace from 'util/namespace';

/**
 * Sample component
 */
class Sample {
    static get Defaults() {
        return {};
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        // this.ns = namespace();

        // ...

        // // Clean up global events to prevent memory leaks and errors, if pages are dynamically loaded using JS
        // // Needed only if attaching listeners to document, window, body or element outside the #ajax-page-loader-wrapper
        // // Requires util/jquery/destroyed.js */
        // $container.on('destroyed', this.destroy.bind(this));

        // // Global events
        // $(window).on(`resize.${ this.ns }`, this.handleResize.bind(this));
    }

    /**
     * Destructor
     * Remove global event listeners, cancel timers
     *
     * @protected
     */
    // destroy () {
    //     // Cleanup global events
    //     $(window).add(document).off(`.${ this.ns }`);
    // }
}

$.fn.sample = createPlugin(Sample);
