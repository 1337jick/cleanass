import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import detect from 'util/detect';
import namespace from 'util/namespace';
import 'util/jquery/inview';

/**
 * Component clones button content for animation
 */
class Button {
    static get Defaults() {
        return {
            cloneContent: false,
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.ns = namespace();

        this.cloned = false;
        this.idleHandles = [];

        if (this.options.cloneContent && detect.hasHoverSupport()) {
            // Clone when button becomes visible + browser is idle
            Promise.all([this.waitIdle(), this.waitInview(), this.waitMouseMove()]).then(this.cloneContent.bind(this));
        }

        $container.on('destroyed', this.destroy.bind(this));
    }

    /**
     * Destructor
     * @protected
     */
    destroy() {
        // Remove global events
        $(window).off(`.${this.ns}`);

        // Cancel idle callbacks
        this.idleHandles.forEach((handle) => {
            cancelIdleCallback(handle);
        });
    }

    /**
     * For for idle
     *
     * @returns {Promise} Promise which is resolved when browser is idle
     * @protected
     */
    waitIdle() {
        return new Promise((resolve) => {
            if (typeof window.requestIdleCallback === 'function') {
                this.idleHandles.push(requestIdleCallback(resolve));
            } else {
                resolve();
            }
        });
    }

    /**
     * For for button being inview
     *
     * @returns {Promise} Promise which is resolved when element is inview
     * @protected
     */
    waitInview() {
        return new Promise((resolve) => {
            this.$container.inview({
                enter: resolve,
                destroyOnEnter: true,
            });
        });
    }

    /**
     * Wait for mouse to be actually moved to prevent performance degradation on page load
     *
     * @returns {Promise} Promise which is resolved when mouse is moved
     * @protected
     */
    waitMouseMove() {
        return new Promise((resolve) => {
            $(window).one(`mousemove.${this.ns}`, resolve);
        });
    }

    /**
     * Clone content
     *
     * @protected
     */
    cloneContent() {
        if (!this.cloned) {
            this.cloned = true;

            const $button = this.$container;
            const $text = $button.children('.btn__content').children('.btn__text');
            const $icon = $button.children('.btn__content').children('.btn__icon');

            // Clone text, make sure there is no another button inside the content
            if (!$text.find('[data-plugin~="button"]').length) {
                $text
                    .addClass('btn__text--clone')
                    .clone()
                    // Don't announce to user when using screen reader
                    .attr('aria-hidden', 'true')
                    // https://developers.google.com/search/docs/advanced/crawling/special-tags
                    .attr('data-nosnippet', '')
                    .insertAfter($text);
            }

            // Clone icon, make sure there is no another button inside the content
            if (!$icon.is('[data-plugin~="button"]') && !$icon.find('[data-plugin~="button"]').length) {
                $icon
                    .addClass('btn__icon--clone')
                    .clone()
                    // Don't announce to user when using screen reader
                    .attr('aria-hidden', 'true')
                    // https://developers.google.com/search/docs/advanced/crawling/special-tags
                    .attr('data-nosnippet', '')
                    .insertAfter($icon);
            }

            $button.addClass('btn--cloned');
        }
    }
}

$.fn.button = createPlugin(Button);
