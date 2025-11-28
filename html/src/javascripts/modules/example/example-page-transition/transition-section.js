import barba from '@barba/core';
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import ResponsiveComponent from 'components/responsive-component';
import uiEventQueue from 'util/parallax/queue';

import USE_AJAX_PAGE_LOADER from 'components/ajax-page-loader/use-ajax-page-loader';

const TRANSITION_SCROLL_DISTANCE = 5;

/**
 * Trigger transition when user scrolls to the bottom / top of the page
 */
class TransitionSection extends ResponsiveComponent {

    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Overwrite responsive component default options and add other
            // default options...

            // Media query for which component is enabled
            enableMq: null,

            //
            url: '',
            transition: 'section-next',
        });
    }

    init() {
        this.$scrollParent = this.$container.scrollParent();
        this.updateConstraints = this.updateConstraints.bind(this);
        this.handleScroll = this.handleScroll.bind(this);
        this.isActive = false;
        this.isReady = false;

        this.constraints = {
            scrollFrom: 0,
            scrollTo: 0,
        };
    }

    /**
     * Enable component
     *
     * @returns {boolean} True if was enabled, otherwise false
     * @protected
     */
    enable() {
        if (super.enable()) {
            this.isActive = false;

            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateConstraints, true);

            // Global events
            this.$scrollParent.on(`scroll.${this.ns}`, this.handleScroll);

            // Wait a little bit before marking as ready to prevent scroll position change
            // from activating this component
            setTimeout(() => {
                this.isReady = true;
            }, 60);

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
            uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);

            // Cleanup global events
            this.$scrollParent.off(`.${this.ns}`);

            return true;
        }
    }

    /**
     * Update constraints
     *
     * @protected
     */
    updateConstraints() {
        const offset = this.$container.pageOffset();

        this.constraints = {
            ready: true,
            scrollFrom: offset.top - TRANSITION_SCROLL_DISTANCE,
            scrollTo: offset.top + TRANSITION_SCROLL_DISTANCE,
        };
    }

    /**
     * Animate transition
     * @protected
     */
    animate() {
        const $link = $('<a class="sr-only" data-ajax-page-ignore-prefetch />')
            .attr('href', this.options.url)
            .attr('data-ajax-page-transition', this.options.transition)
            .appendTo(this.$container);

        // Expand header
        if ($.fn.stickyHeader) {
            $('[data-plugin~="stickyHeader"]').stickyHeader('expand');
        }

        // Cleanup
        this.disable();
        this.isActive = false;

        if (USE_AJAX_PAGE_LOADER) {
            barba.go(this.options.url, $link.get(0));
        } else {
            // @TODO Use CSS view transition API
            // https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
            window.location = this.options.url;
        }
    }

    /**
     * On scroll check if user has scrolled before adding inview listeners,
     * otherwise it will trigger page change (back to previous page) after page is loaded
     *
     * @protected
     */
    handleScroll() {
        const scroll = $(window).scrollTop();

        if (!this.isActive && this.isReady && (scroll < this.constraints.scrollFrom || scroll > this.constraints.scrollTo)) {
            this.isActive = true;
        }

        if (this.isActive && scroll >= this.constraints.scrollFrom && scroll <= this.constraints.scrollTo) {
            this.animate();
        }
    }
}

$.fn.transitionSection = createPlugin(TransitionSection);
