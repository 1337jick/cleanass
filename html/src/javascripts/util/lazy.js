import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * Lazy loading
 * Elements use native `loading="lazy"` attribute, this plugin is used to force load images or iframes immediately
 * or to observe when they are loaded.
 * This plugin doesn't do anything regarding actual loading.
 */
class Lazy {
    static get Defaults() {
        return {};
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$element = this.$container.find('[loading="lazy"]').addBack('[loading="lazy"]');
        this.callbacks = [];
        this.isLoaded = this.complete();

        if (!this.isLoaded) {
            this.$container.on('load error', this.setIsLoaded.bind(this));
        }
    }

    /**
     * Mark image or iframe as loaded
     * @protected
     */
    setIsLoaded() {
        this.isLoaded = true;

        // Trigger global event
        this.$container.trigger('appear');

        // Emit callbacks
        this.emit();
    }

    /**
     * Emit callbacks
     * @protected
     */
    emit() {
        this.callbacks.forEach(callback => callback());
        this.callbacks = [];
    }

    /**
     * Check if image or iframe is loaded
     * If iframe is loaded before the lazy plugin has initialized then it's marked as `.complete` in html/src/html/macros/video-vimeo.twig
     * @protected
     */
    complete() {
        if (this.isLoaded || !this.$element.length) {
            return true;
        } else if (this.$element.is('img, iframe') && this.$element.get(0).complete) {
            this.setIsLoaded();
            return true;
        } else {
            return false;
        }
    }

    /**
     * Load image immediately
     *
     * @param {function} callback Callback which is called when image is loaded
     */
    show(callback) {
        if (this.complete()) {
            if (typeof callback === 'function') {
                callback();
            }
        } else {
            if (typeof callback === 'function') {
                this.callbacks.push(callback);
            }

            // Force load image or iframe immediately
            this.$element.attr('loading', 'eager');
        }
    }
}

$.fn.lazy = createPlugin(Lazy, {
    api: [
        'complete',
        'show',
        'instance',
    ],
});
