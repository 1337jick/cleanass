/* eslint no-unused-vars: ["off"] */
import $ from 'common/jquery';

import 'util/jquery/destroyed';
import 'util/jquery/inview';
import ResponsiveComponent from 'components/responsive-component';
import PropertyAnimation from 'util/animation/property-animation';
import uiEventQueue from 'util/parallax/queue';

/**
 * Sticky super class
 *
 * Calculates scroll position and % of how much sticky has progressed
 * Loads all images immediatelly when sticky becomes visible to the user
 */
export default class Sticky extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Media query for which sticky slider is enabled, null if enabled for all resolutions
            // Eg. 'md-up'
            enableMq: 'md-up',

            // Enabled for devices with hover support
            enableHover: true,

            // Enabled for devices with touch
            enableTouch: true,

            // Position is animated instead of precisely matching scroll position
            animated: false,

            // Content selector, used to adjust scroll position and set --sticky-content-height CSS variable
            contentSizeSelector: '[data-scroll-sticky]',
        });
    }

    init() {
        this.$contentSizer = this.$container.find(this.options.contentSizeSelector);
        this.$scrollParent = this.$container.scrollParent();

        this.constraints = {};
        this.position = 0;
        this.isVisible = false;
        this.imagesLoaded = false;
        this.animation = null;
        this.stickyContentHeight = 0;

        // Trigger `update` each time content is scrolled even if position didn't changed
        // This is used by sticky-slider.js
        this.forceScrollTrigger = this.forceScrollTrigger || false;

        this.updateConstraints = this.updateConstraints.bind(this);
        this.handleAfterResize = this.handleAfterResize.bind(this);
        this.reset = this.reset.bind(this);
    }

    /**
     * Enable component
     *
     * @returns {boolean} True if was enabled, otherwise false
     * @protected
     */
    enable() {
        if (super.enable()) {
            uiEventQueue.add(uiEventQueue.QUEUE_RESET, this.reset, true);
            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateConstraints, true);
            uiEventQueue.add(uiEventQueue.QUEUE_APPLY, this.handleAfterResize, true);

            // Global events
            this.$scrollParent.on(`scroll.${this.ns}`, this.handleScroll.bind(this));

            // Load and show all images when this component becomes visible
            this.$container.inview({
                enter: () => {
                    this.isVisible = true;
                    this.handleResize();
                    this.handleViewportEnter();
                },
                leave: () => {
                    this.isVisible = false;
                },
            });

            // Position is animated instead of precisely matching scroll position
            if (this.options.animated) {
                const animationOptions = typeof this.options.animated === 'boolean' ? {} : this.options.animated;

                this.animation = new PropertyAnimation(this.position, {
                    strength: animationOptions.strength || 0.05,
                    precision: 0.0001,
                    update: this.update.bind(this),
                });
            }

            return true;
        }
    }

    /**
     * Disable component
     *
     * @returns {boolean} True if was disabled, otherwise false
     * @protected
     */
    disable() {
        if (super.disable()) {
            uiEventQueue.remove(uiEventQueue.QUEUE_RESET, this.reset);
            uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);
            uiEventQueue.remove(uiEventQueue.QUEUE_APPLY, this.handleAfterResize);

            // Cleanup global events
            this.$scrollParent.off(`.${this.ns}`);

            this.$container.inview('destroy');

            if (this.animation) {
                this.animation.destroy();
                this.animation = null;
                this.update(this.position);
            }

            return true;
        }
    }

    /**
     * Load and show all images instantly
     */
    showAllImages() {
        if (!this.imagesLoaded) {
            this.imagesLoaded = true;
            this.$container.find('[data-plugin~="lazy"]').lazy('show');
        }
    }

    /**
     * Handle resize event, update constraints and view
     *
     * @protected
     */
    handleResize() {
        this.updateConstraints();
        this.handleAfterResize();

        // Force update
        this.handleScroll(true);
    }

    /**
     * Returns constraints
     *
     * @returns {object} Constraints
     * @protected
     */
    getConstraints() {
        const top = this.$container.pageOffset().top;
        const height = this.$container.height();
        const distance = Math.max(0, height - window.innerHeight);

        // If content height is smaller than viewport height that causes space where content
        // is not moving while still being sticky, we adjust scrollTo position to compensate
        const contentHeight = this.getStickyContentHeight();
        const heightOffset = contentHeight ? window.innerHeight - contentHeight : 0;

        return {
            scrollFrom: top,
            scrollTo: top + distance + heightOffset,
            distance: distance,
        };
    }

    /**
     * Update constraints
     *
     * @protected
     */
    updateConstraints() {
        this.constraints = this.getConstraints();
    }

    /**
     * On scroll update content
     *
     * @param {boolean} [force=false] Force update
     * @protected
     */
    handleScroll(force = false) {
        if (!this.constraints || !this.isVisible) return;

        const constraints = this.constraints;
        const scroll = this.$scrollParent.scrollTop();
        const position = (scroll - constraints.scrollFrom) / (constraints.scrollTo - constraints.scrollFrom);
        const positionClamped = Math.max(0, Math.min(1, position));

        if (positionClamped !== this.position || force === true || this.forceScrollTrigger) {
            this.position = positionClamped;

            if (this.animation) {
                this.animation.set(positionClamped);
            } else {
                this.update(positionClamped);
            }
        }
    }

    /**
     * UI queue update
     *
     * @protected
     */
    handleAfterResize() {
        if (this.animation) {
            this.update(this.animation.get());
        } else {
            this.update(this.position);
        }
    }

    /**
     * Update view
     *
     * @param {number} position Position from 0 to 1
     * @protected
     */
    update(position) {
        // Should be overwritten
    }

    /**
     * Reset view
     *
     * @protected
     */
    reset() {
        // Update height
        const $contentSizer = this.$contentSizer;

        if ($contentSizer.length) {
            $contentSizer.get(0).style.removeProperty('--sticky-content-height');

            const contentHeight = this.getStickyContentHeight();
            if (contentHeight !== this.stickyContentHeight) {
                this.stickyContentHeight = contentHeight;
                this.$container.get(0).style.setProperty('--sticky-content-height', `${contentHeight}px`);
                this.$container.trigger('appear');
            }
        }
    }

    /**
     * Returns sticky content height
     *
     * @returns {number} Content height
     * @protected
     */
    getStickyContentHeight() {
        return this.$contentSizer.outerHeight();
    }

    /**
     * Container is in the viewport
     *
     * @protected
     */
    handleViewportEnter() {
        this.showAllImages();
    }
}
