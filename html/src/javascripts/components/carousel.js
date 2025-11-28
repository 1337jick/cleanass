/* eslint no-unused-vars: ['off'] */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import * as easings from 'util/animation/easings-simple';
import responsive from 'util/responsive';
import detect from 'util/detect';
import 'util/jquery/find-element';
import 'util/jquery/inview';

import ResponsiveComponent from 'components/responsive-component';

import KeenSlider from 'lib/keen-slider/keen-slider';
import transformBreakpoints from 'components/carousel/breakpoints';
import effectLoop from 'components/carousel/effect-loop';
import effectFadeLeft from 'components/carousel/effect-fade-left';
import effectFade from 'components/carousel/effect-fade';

const EVENT_CHANGE = 'change.carousel';
const EVENT_MOVE = 'move.carousel';
const EVENT_NEXT = 'next.carousel';
const EVENT_PREV = 'prev.carousel';

const EFFECTS = {
    loop: effectLoop,
    fadeLeft: effectFadeLeft,
    fade: effectFade,
};

const KEYCODE_ARROW_RIGHT = 39;
const KEYCODE_ARROW_LEFT = 37;

/**
 * Keen Carousel wrapper component
 */
export default class Carousel extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Thumbnails selector
            thumbnailsSelector: '.js-carousel-thumbnail',

            // List selector
            listSelector: '.js-carousel-list',

            // List item selector
            itemSelector: '.js-carousel-item',

            // Element which displays current index
            counterSelector: '.js-carousel-counter',

            // Previous / next button selector
            nextSelector: '.js-carousel-next',
            prevSelector: '.js-carousel-prev',

            // Slides per view
            slidesPerView: 1,

            // Keen carousel options
            loop: false,

            // Allow dragging
            controls: true,

            // Breakpoint specific configuration, same as 'responsive' but instead of specific
            // resolutions in pixels keys are breakpoint names, eg. {'lg-up': {...}, 'xs-up': {...}}
            breakpoints: null,

            // Centered
            centered: false,

            // Space separated list of animation effect names
            effects: null,

            // Preserve position between page changes
            preservePosition: false,

            // Animation duration
            duration: 1000,

            // Animation duration when swiping
            moveDuration: 1200,

            // Spacing between slides
            spacing: 0,

            // easing
            easing: 'easeFreeCarousel',
            nextPrevEasing: 'easeCarousel',

            // Change to item which is out of view when that item is clicked
            changeOnClick: false,

            // Change to item via arrow-right arrow-left keys
            changeOnKey: false,
        });
    }

    init() {
        const $container = this.$container;

        if (typeof this.options.easing === 'string' && easings[this.options.easing]) {
            this.options.easing = easings[this.options.easing];
        }
        if (typeof this.options.nextPrevEasing === 'string' && easings[this.options.nextPrevEasing]) {
            this.options.nextPrevEasing = easings[this.options.nextPrevEasing];
        }

        this.$carousel = $container.findElement(this.options.listSelector) || $container;
        this.$thumbnails = $container.findElement(this.options.thumbnailsSelector) || $();
        this.$counter = $container.findElement(this.options.counterSelector) || $();
        this.$next = $container.findElement(this.options.nextSelector) || $();
        this.$prev = $container.findElement(this.options.prevSelector) || $();
        this.$items = $container.findElement(this.options.itemSelector) || $();

        // Item data for effects, each effect creates
        // { effect: object, itemData: [ data for each of the carousel items ] }
        this.effectData = [];

        // When slider is initialized move to index
        this.onReadyMoveToIndex = null;

        // When parent component content is shown / hidden then this component maybe become visible / hidden
        // and has to be updated
        this.$parents = $container.parent().closest('[data-plugin*="accordion"], [data-plugin*="tabs"], [data-plugin*="modal"], [data-plugin*="contentAnimation"]');
    }

    /**
     * Initialize effects
     *
     * @protected
     */
    initEffect() {
        // Destroy old effects
        this.effectData.forEach((effect) => {
            effect.itemData.forEach((item) => {
                if (item.teardown) {
                    item.teardown();
                }
            });
        });

        // Find valid effects
        this.effects = typeof this.options.effects === 'string' ? this.options.effects.split(' ') : Array.isArray(this.options.effects) ? this.options.effects : [];
        this.effects = this.effects.filter((effect) => effect in EFFECTS);

        // Initialize effects
        this.effectData = this.effects.map((effectName) => {
            const effect = EFFECTS[effectName];
            const $items = this.$items;
            const effectData = {
                effect: effect,
                itemData: [],
            };

            if (effect && effect.setup) {
                for (let i = 0; i < $items.length; i++) {
                    const data = effect.setup.call(this, $items.eq(i));

                    effectData.itemData.push({
                        data: data,
                        teardown: effect.teardown ? effect.teardown.bind(this, $items.eq(i), data) : null,
                    });
                }
            }

            return effectData;
        });
    }

    /**
     * Create carousel, initialize effects, add event listeners
     *
     * @protected
     */
    enable() {
        if (super.enable()) {
            const options = this.options;
            const $carousel = this.$carousel;
            const ns = this.ns;
            const heightBefore = this.$container.height();

            this.resolveOptions();

            this.$container.removeClass('carousel--not-ready').addClass('carousel--ready');

            this.slider = new KeenSlider($carousel.get(0), {
                slides: options.itemSelector,
                loop: options.loop,
                controls: options.controls,
                slidesPerView: options.slidesPerView,
                centered: options.centered,

                // If actual slide count is < slidesPerView then don't stretch actual slides
                autoAdjustSlidesPerView: false,

                breakpoints: transformBreakpoints(options.breakpoints),
                slideChanged: this.updateNavigation.bind(this),
                move: this.move.bind(this),

                // Animation duration
                duration: options.duration,
                nextPrevDuration: options.nextPrevDuration,

                easing: this.options.easing,
                nextPrevEasing: this.options.nextPrevEasing,
            });

            // Initialize effect
            this.initEffect();

            // Restore carousel position
            if (this.onReadyMoveToIndex) {
                this.slider.moveToSlide(this.onReadyMoveToIndex, 0);
            } else {
                // Reset effect
                this.move(this.slider);
            }

            if (options.preservePosition) {
                const position = localStorage.getItem(`${this.$container.get(0).id}-index`);
                const index = position ? parseInt(position, 10) : 0;

                if (index) {
                    this.slider.moveToSlide(index, 0);
                }
            }

            // On thumbnail click open item
            this.$thumbnails.on('click', this.handleThumbnailClick.bind(this));

            // On item click open slide to item
            this.$items.on('click', this.handleItemClick.bind(this));

            // Update when 'appear' event which is triggered by tabs / accordion / modal / content animation
            this.$parents.on(`opened.accordion.${ns} change.tabs.${ns} open.modal.${ns} open.animation.${ns}`, this.update.bind(this));

            // Re-initialize plugins, if in case of items are duplicated
            $carousel.plugins();

            // Navigation
            this.$next.removeClass('is-hidden').on(`returnkey.${ns} mousedown.${ns}`, this.next.bind(this));
            this.$prev.removeClass('is-hidden').on(`returnkey.${ns} mousedown.${ns}`, this.prev.bind(this));

            // Arrow-right arrow-left keydown navigation
            if(this.options.changeOnKey) {
                this.$container.inview({
                    enter: () => {
                        this.isVisible = true;
                    },
                    leave: () => {
                        this.isVisible = false;
                    },
                });

                $(document).on(`keydown.${ns}`, this.handleKeyDown.bind(this));
            }

            // Update navigation
            this.updateNavigation();

            $(window).on(`resize.${ns}`, () => {
                this.resolveOptions();

                // Initialize effect
                this.initEffect();
            });

            // Carousel rendering can change the height of the element, make sure smooth
            // scroll is updated
            if (heightBefore !== this.$container.height()) {
                $carousel.trigger('appear');
            }

            return true;
        }
    }

    /**
     * Destroy carousel and detach events
     *
     * @protected
     */
    disable() {
        if (super.disable()) {
            const ns = this.ns;
            const $container = this.$container;
            const $carousel = this.$carousel;
            const $slides = this.$carousel.find(this.options.itemSelector);

            $container.addClass('carousel--not-ready').removeClass('carousel--ready');

            $carousel.add(window).add(this.$parents).add($container).add(this.$prev).add(this.$next).off(`.${ns}`);

            this.slider.destroy();

            // Reset slides CSS
            $slides.css('min-width', '').css('max-width', '').css('transform', '');

            return true;
        }
    }

    /**
     * Update carousel
     */
    update() {
        if (this.slider) {
            this.slider.refresh();
            this.slider.resize();
            this.slider.moveToSlide(this.slider.details().absoluteSlide || 0, 0);

            this.updateNavigation();
        }
    }

    /**
     * Scroll to previous screen
     */
    prev() {
        this.slider.prev();
        this.triggerEvent(EVENT_PREV);
    }

    /**
     * Scroll to next screen
     */
    next() {
        this.slider.next();
        this.triggerEvent(EVENT_NEXT);
    }

    /**
     * Scroll to slide
     *
     * @param {number} index Slide index
     */
    open(index) {
        if (this.enabled) {
            this.slider.moveToSlide(index, true);
        } else {
            // Slider hasn't been created yet
            this.onReadyMoveToIndex = index;
        }
    }

    /**
     * Move to slide instantly
     *
     * @param {number} index Slide index
     */
    swap(index) {
        if (this.enabled) {
            this.slider.moveToSlide(index, 0);
        } else {
            // Slider hasn't been created yet
            this.onReadyMoveToIndex = index;
        }
    }

    /**
     * Shows or hides next / prev buttons depending on whether there are more items
     * to which to scroll to
     * Updates counter text
     * Updates thumbnail active state
     *
     * @protected
     */
    updateNavigation() {
        if (!this.slider) return;

        const options = this.options;
        const details = this.slider.details();
        const index = details.relativeSlide;
        const itemCount = details.size;

        this.$prev.toggleClass('is-disabled', !options.loop && index === 0);
        this.$next.toggleClass('is-disabled', !options.loop && index === itemCount - details.slidesPerView);

        this.$prev.add(this.$next).toggleClass('is-invisible', itemCount <= details.slidesPerView);

        // Item index text
        this.$counter.text(index + 1);

        // Thumbnails
        this.$thumbnails.removeClass('is-active').eq(index).addClass('is-active');

        // Save position in local storage
        if (this.options.preservePosition) {
            localStorage.setItem(`${this.$container.get(0).id}-index`, index);
        }

        this.triggerEvent(EVENT_CHANGE);
    }

    /**
     * Trigger event
     *
     * @param {string} name Event name
     * @protected
     */
    triggerEvent(name) {
        if (this.slider) {
            const details = this.slider.details();
            const index = details.relativeSlide;
            const itemCount = details.size;

            this.$container.trigger(name, {
                index: index,
                count: itemCount,
                details: details,
            });
        }
    }

    /**
     * Apply to options object 'breakpoints'
     *
     * @returns {object} Options
     * @protected
     */
    resolveOptions() {
        const originalOptions = this.originalOptions || (this.originalOptions = this.options);
        const breakpoints = originalOptions.breakpoints;
        const options = (this.options = $.extend({}, originalOptions));

        for (let query in breakpoints) {
            if (query === 'touch' && !detect.hasHoverSupport()) {
                $.extend(options, breakpoints[query]);
            } else if (query === 'hover' && detect.hasHoverSupport()) {
                $.extend(options, breakpoints[query]);
            } else if (responsive.matches(query)) {
                $.extend(options, breakpoints[query]);
            }
        }
    }

    /**
     * Transform slides
     *
     * @param {object} slider Slider
     * @protected
     */
    move(slider) {
        const effectData = this.effectData;
        const count = effectData.length;

        effectData.forEach((item, index) => {
            const effect = item.effect;
            const itemData = item.itemData;

            if (effect.update) {
                const $items = this.$items;
                const details = slider.details();

                // Spacing is missing from KeenSlider details, add it
                details.spacing = this.options.spacing || 0;

                details.screenWidth = $(window).width() || 0;

                for (let i = 0; i < $items.length; i++) {
                    effect.update.call(this, details, i, $items.eq(i), itemData[i] ? itemData[i].data : {});
                }
            }
        });

        // Trigger event when we have gone through all effects
        this.triggerEvent(EVENT_MOVE);
    }

    // /**
    //  * On keydown switch next/prev item
    //  *
    //  * @param {object} event Event
    //  * @protected
    //  */
    handleKeyDown(event) {
        // If document is focused on input or slider is not visible -> skip
        if(document.activeElement.matches('input, textarea, select') || !this.isVisible) {
            return;
        }

        if (event.keyCode === KEYCODE_ARROW_RIGHT) {
            this.next();
        }
        if (event.keyCode === KEYCODE_ARROW_LEFT) {
            this.prev();
        }
    }

    /**
     * On thumbnail click open item
     *
     * @param {object} event Event
     * @protected
     */
    handleThumbnailClick(event) {
        const $thumbnails = this.$thumbnails;
        const index = $thumbnails.index(event.currentTarget);

        this.slider.moveToSlide(index);
    }

    /**
     * On item click slide to item if it's not in view
     *
     * @param {object} event Event
     * @protected
     */
    handleItemClick(event) {
        if (this.options.changeOnClick) {
            const $items = this.$items;
            const index = $items.index(event.currentTarget);
            const info = this.slider.details();
            const relIndex = (index - info.relativeSlide + info.size) % info.size;

            // Check if it's not in viewport already
            if (relIndex < 0 || relIndex >= info.slidesPerView) {
                this.slider.moveToSlideRelative(index, true);
            }
        }
    }
}

$.fn.carousel = createPlugin(Carousel, {
    api: [
        'open',
        'swap',
        'next',
        'prev',
        'instance',
        'init',
        'enable',
        'update',
        'updateNavigation',

        // Used by carouselSync
        'move',
    ],
});

$.fn.carousel.effects = EFFECTS;
