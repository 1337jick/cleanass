import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import Sticky from 'components/sticky';

/**
 * Sticky slider which scrolls horizontally when scrolled vertically
 */
export default class StickySlider extends Sticky {
    static get Defaults() {
        return $.extend({}, Sticky.Defaults, {
            // Media query for which sticky slider is enabled, null if enabled for all resolutions
            // Eg. 'md-up'
            enableMq: 'md-up',
            contentSizeSelector: '[data-sticky-slider-content]',
        });
    }

    init() {
        const isCustomScroll = $.isCustomScroll();
        this.forceScrollTrigger = isCustomScroll;
        this.smoothScroll = isCustomScroll ? $(window).data('smooth-scroll') : null;
        this.$sliderContent = this.$container.find('[data-sticky-slider-content]');
        this.height = 0;

        if (!this.$sliderContent.length) {
            throw new Error('StickySlider content `[data-sticky-slider-content]` not found');
        }

        super.init();
    }

    enable() {
        if (super.enable()) {
            this.$sliderContent.attr('data-sticky-slider-content-ready', '');
            this.handleResize();
        }
    }

    /**
     * Returns constraints
     *
     * @returns {object} Constraints
     * @protected
     */
    getConstraints() {
        const constraints = super.getConstraints();
        const $sliderContent = this.$sliderContent;
        const viewportWidth = Math.min(window.innerWidth, $sliderContent.get(0).offsetWidth);
        const scrollWidth = $sliderContent.get(0).scrollWidth;

        return $.extend(constraints, {
            maxScroll: Math.max(0, scrollWidth - viewportWidth),
        });
    }

    /**
     * Handle resize event
     * Updates height and CSS variable for content height
     *
     * @protected
     */
    handleAfterResize() {
        super.handleAfterResize();

        const $container = this.$container;
        const height = this.constraints.maxScroll + window.innerHeight;

        if (height !== this.height) {
            this.height = height;

            $container.css('min-height', `${height}px`);
            $container.get(0).style.setProperty('--sticky-full-height', `${height}px`);
            $container.trigger('resize').trigger('appear');

            // Force custom scroll limit update, otherwise changing scroll may not work
            // by other plugins before resize event triggers
            if ($.fn.scroller && $.isCustomScroll && $.isCustomScroll()) {
                $('body').scroller('instance').scroller.scroll.setScrollLimit();
            }
        }
    }

    /**
     * Update view
     *
     * @param {number} position Position from 0 to 1
     * @protected
     */
    update(position) {
        const constraints = this.constraints;
        const offsetX = position * constraints.maxScroll * -1;
        const stickyParallax = this.smoothScroll ? this.getSmoothScrollParallax() : null;

        if (stickyParallax && !this.options.animated) {
            // Smooth scroll is used, we need to apply original transform + offset
            // We apply style to the [data-scroll-sticky] element
            const offsetY = this.getSmoothScrollOffset(stickyParallax);
            this.$contentSizer.css('transform', `matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ${offsetX}, ${offsetY}, 0, 1)`);
        } else {
            // Apply only offset, vertical position is sticky using `position: sticky`
            // We apply style to the [data-sticky-slider-content] element
            this.$sliderContent.css('transform', `translateX(${offsetX}px)`);
        }

        // Event
        this.$container.trigger('move.sticky-slider', {
            position: position,
            offset: offsetX,
        });
    }

    /**
     * Reset view
     *
     * @protected
     */
    reset() {
        this.$sliderContent.css('transform', '');

        // Event
        this.$container.trigger('move.sticky-slider', {
            position: 0,
            offset: 0,
        });
    }

    /**
     * Calculates smooth scroll offset the same way it's done in Smooth.js
     *
     * @returns {number} Smooth scroll offset
     * @protected
     */
    getSmoothScrollOffset (current) {
        const scroll = this.$scrollParent.scrollTop();

        if (current.inView) {
            return scroll - current.top + window.innerHeight;
        } else {
            if (scroll < current.top - window.innerHeight && scroll < current.top - window.innerHeight / 2) {
                return 0;
            } else {
                return current.bottom - current.top + window.innerHeight;
            }
        }
    }

    /**
     * Returns Locomotive smooth scroll parallaxElement
     *
     * @protected
     */
    getSmoothScrollParallax() {
        const instance = this.smoothScroll;

        if (instance) {
            const sticky = this.$contentSizer.get(0);
            const elements = instance.scroller.scroll.parallaxElements;

            for (let key in elements) {
                const item = elements[key];

                if (item.el === sticky) {
                    return item;
                }
            }
        }

        return null;
    }
}

$.fn.stickySlider = createPlugin(StickySlider);
