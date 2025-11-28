/* eslint no-unused-vars: ["off"] */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import namespace from 'util/namespace';
import ResponsiveComponent from 'components/responsive-component';
import PropertyAnimation from 'util/animation/property-animation';
import { getTranslate } from 'util/css/get-translate';

/**
 * Cursor follows mouse cursor
 */
class Cursor extends ResponsiveComponent {

    static get Defaults () {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // On touch devices there is no mouse pointer which to follow
            'enableTouch': false,

            // Only while component is in viewport
            'enableOnlyInView': true,

            // Show default cursor
            'showDefaultCursor': false,

            // Hide cursor when going outside container and hidden areas
            'isHideable': true,
        });
    }

    /**
     * Initialize components
     * Called during constructor
     *
     * @protected
     */
    init () {
        const $container = this.$container;
        const options = this.options;

        this.nsglobal = namespace();
        this.$targetContainer = $container.find('.js-cursor-target-container');

        if (!this.$targetContainer.length) {
            this.$targetContainer = $container;
        }

        this.$buttonWrapper = $container.find('.js-cursor-button');

        this.isVisible = false;
        this.isRight = false;

        this.$scrollParent = $container.scrollParent();
        this.$stickyParent = this.$targetContainer.closest('[data-scroll-sticky]');
        if (this.$stickyParent.length) {
            const target = this.$stickyParent.data('scrollTarget');
            this.$stickyParentTarget = target ? this.$stickyParent.closest(target) : this.$stickyParent.parent();
        }
        this.$sectionParent = this.$targetContainer.closest('[data-scroll-section]');
        this.$hiddenSpot = this.$container.find('.js-cursor-hidden-spot');

        this.mouse = { x: 0, y: 0 };
        this.constraints = { width: 0, top: 0, x: 0, y: 0 };
        this.scroll = this.getScroll();

        // Cursor position animation
        this.cursor = new PropertyAnimation({ mouseX: 0, x: 0, y: 0 }, {
            strength: options.showDefaultCursor ? 0.25 : 0.5,
            update: this.updateStyles.bind(this)
        });

        // Add global mouse position event listeners, we do it here instead of `enabled`
        // to make sure all mouse movement events are registered and we have correct mouse position
        // known when it will be enabled
        $(window)
            .on(`mousemove.${ this.nsglobal }`, this.handleMouseMove.bind(this));
    }

    /**
     * Callback when component is enabled
     *
     * @protected
     */
    enable () {
        if (super.enable()) {
            // Add listeners, set styles, etc.
            const ns = this.ns;

            $(window).on(`scroll.${ ns }`, this.handleScroll.bind(this));
            $(window).on(`resize.${ ns }`, this.handleResize.bind(this));
            $(document).on(`mouseleave.${ ns }`, this.hide.bind(this));

            // Hide button, it will be shown when needed using animation
            if (this.options.isHideable) {
                this.$buttonWrapper.addClass('is-invisible');
            }

            // Hide default cursor
            if (!this.options.showDefaultCursor) {
                this.$targetContainer.css('cursor', 'none');
            }

            this.handleResize();
        }
    }

    /**
     * Callback when component is disabled
     * Also called during destroy
     *
     * @protected
     */
    disable () {
        if (super.disable()) {
            // Remove listeners, remove styles, etc.
            const ns = this.ns;

            this.isVisible = false;
            $(window).add(document).off(`.${ ns }`);
            this.$container.css('cursor', '');
            this.cursor.set({
                mouseX: 0,
                x: 0,
                y: 0,
            });
        }
    }

    /**
     * Destructor, called by parent class
     *
     * @protected
     */
    destroy () {
        super.destroy();

        // Remove global event listeners
        $(window).off(`.${ this.nsglobal }`);
    }

    /**
     * On mouse movement save mouse position and update the UI
     *
     * @param {Event} event Event
     * @protected
     */
    handleMouseMove (event) {
        this.mouse.x = event.clientX;
        this.mouse.y = event.clientY;

        if (this.enabled) {
            this.checkMousePosition();
            this.updateAnimation();
        }
    }

    /**
     * Detect when mouse leaves target container
     *
     * @protected
     */
    checkMousePosition () {
        const targetFrom = Math.floor(this.constraints.targetTop - this.scroll.y);
        const targetTo = Math.ceil(targetFrom + this.constraints.targetHeight);
        const targetLeft = Math.floor(this.constraints.targetLeft - this.scroll.x);
        const targetToLeft = Math.ceil(targetLeft + this.constraints.targetWidth);
        const isInside = this.mouse.y >= targetFrom && this.mouse.y < targetTo && this.mouse.x >= targetLeft && this.mouse.x < targetToLeft;
        let isInsideSpot = false;

        if (this.constraints.hiddenSpots) {
            this.constraints.hiddenSpots.forEach((spot) => {
                const spotFrom = Math.floor(spot.top - this.scroll.y);
                const spotTo = Math.ceil(spotFrom + spot.height);
                const spotLeft = Math.floor(spot.left - this.scroll.x);
                const spotToLeft = Math.ceil(spotLeft + spot.width);

                const isInsideThisSpot = this.mouse.y >= spotFrom && this.mouse.y <= spotTo && this.mouse.x >= spotLeft && this.mouse.x <= spotToLeft;

                if (isInsideThisSpot) {
                    isInsideSpot = true;
                }
            });
        }

        if (!isInside || isInsideSpot) {
            this.hide();
        } else if (isInside && !isInsideSpot) {
            this.show();
        }
    }

    /**
     * Returns scroll position, it's used to calculate cursor offset
     * If cursor is inside the sticky and it's actually sticky, then we can ignore scroll position
     *
     * @returns {number} Scroll position
     * @protected
     */
    getScroll () {
        if (this.$stickyParent.length) {
            const rect = this.$stickyParent.get(0).getBoundingClientRect();
            const rectTarget = this.$stickyParentTarget.get(0).getBoundingClientRect();

            return {
                x: rectTarget.left - rect.left,
                y: rectTarget.top - rect.top + this.$scrollParent.scrollTop()
            };
        } else if (this.$sectionParent.length) {
            return {
                x: 0,
                y: this.$scrollParent.scrollTop()
            };
        } else {
            return {x: 0, y: 0};
        }
    }

    /**
     * On scroll save scroll position and update UI
     *
     * @protected
     */
    handleScroll () {
        this.scroll = this.getScroll();

        this.checkMousePosition();
        this.updateStyles();
    }

    /**
     * On resize update constraints
     *
     * @protected
     */
    handleResize () {
        this.hiddenSpots = [];
        this.$buttonWrapper.css('transform', '');

        const containerOffset = this.$container.pageOffset();
        const targetOffset = this.$targetContainer.pageOffset();

        // Ignore transforms on page content, it's used for page animations
        const $wrapper = this.$container.closest('.js-page-content-wrapper');
        const translate = getTranslate($wrapper);

        this.constraints.width = containerOffset.width;
        this.constraints.top = containerOffset.top - translate.y;
        this.constraints.x = containerOffset.left;
        this.constraints.y = containerOffset.top - translate.y;
        this.constraints.targetTop = targetOffset.top - translate.y;
        this.constraints.targetLeft = targetOffset.left;
        this.constraints.targetHeight = targetOffset.height;
        this.constraints.targetWidth = targetOffset.width;
        this.constraints.hiddenSpots = [];

        this.$hiddenSpot.each((index, spot) => {
            const spotOffset = $(spot).pageOffset();

            this.constraints.hiddenSpots.push({
                top: spotOffset.top - translate.y,
                left: spotOffset.left,
                height: spotOffset.height,
                width: spotOffset.width,
            });
        });

        this.updateAnimation();
        this.handleScroll();
    }

    /**
     * Show cursor
     *
     * @protected
     */
    show () {
        if (!this.isVisible) {
            this.isVisible = true;

            if (this.options.isHideable) {
                this.$buttonWrapper.transitionstop(() => {
                    this.$buttonWrapper.transition('fade-in');
                });

                // Hide default cursor
                if (!this.options.showDefaultCursor) {
                    this.$targetContainer.css('cursor', 'none');
                }
            }
        }
    }

    /**
     * Hide cursor
     *
     * @protected
     */
    hide () {
        if (this.isVisible) {
            this.isVisible = false;

            if (this.options.isHideable) {
                this.$buttonWrapper.transitionstop(() => {
                    this.$buttonWrapper.transition('fade-out', {
                        after: () => {
                            this.$buttonWrapper.removeClass('is-hidden').addClass('is-invisible');
                        }
                    });
                });
                this.$container.css('cursor', '');
            }
        }
    }

    /**
     * Update animation properties
     *
     * @protected
     */
    updateAnimation () {
        this.cursor.set({
            mouseX: this.mouse.x,
            x: this.mouse.x - this.constraints.targetLeft,
            y: this.mouse.y - this.constraints.targetTop,
        });
    }

    /**
     * Update position
     *
     * @protected
     */
    updateStyles () {
        const position = this.cursor.get();
        const x = position.x + this.scroll.x;
        const y = position.y + this.scroll.y;

        this.$buttonWrapper.css('transform', `translate(${ x }px, ${ y }px)`);

        const isRight = x > this.constraints.width / 2;
        if (isRight !== this.isRight) {
            this.isRight = isRight;
            this.$buttonWrapper
                .toggleClass('cursor--left', !isRight)
                .toggleClass('cursor--right', isRight);
        }
    }
}

$.fn.cursor = createPlugin(Cursor);
