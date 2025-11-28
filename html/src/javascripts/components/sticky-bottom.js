import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import ResponsiveComponent from 'components/responsive-component';
import USE_SMOOTH_SCROLL from 'components/smooth-scroll/use-smooth-scroll';
import isValidSelector from 'util/jquery/is-valid-selector';
import { getPadding } from 'util/css/get-padding';
import uiEventQueue from 'util/parallax/queue';
import { roundByDPR } from 'util/position/round-by-dpr';

/**
 * Plugin which makes sticky content to scroll through before becoming
 * sticky if sticky content is larger than viewport height
 */
class StickyBottom extends ResponsiveComponent {
    /**
     * Initialize component, called once
     *
     * @protected
     */
    init() {
        this.$stickyTarget = this.getStickyTarget();

        this.resetStyles = this.resetStyles.bind(this);
        this.updateConstraints = this.updateConstraints.bind(this);
        this.updateStyles = this.updateStyles.bind(this);

        this.constraints = null;
    }

    /**
     * Returns sticky target
     *
     * @returns {jQuery} Sticky target element
     */
    getStickyTarget() {
        if (USE_SMOOTH_SCROLL) {
            const stickyTarget = this.$container.data('scrollTarget');
            const $stickyTarget = stickyTarget && isValidSelector(stickyTarget) ? $(stickyTarget) : null;

            return $stickyTarget && $stickyTarget.length ? $stickyTarget : this.$container.parent();
        } else {
            return this.$container.parent();
        }
    }

    /**
     * Callback when component is enabled
     */
    enable() {
        if (super.enable()) {
            uiEventQueue.add(uiEventQueue.QUEUE_RESET, this.resetStyles);
            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateConstraints, true);
            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateStyles);

            // Trigger update to make sure 'data-scroll-offset' is handled
            // by Locomotive scroll
            if (USE_SMOOTH_SCROLL) {
                const scroller = $(window).data('smooth-scroll');
                if (scroller && scroller.updateDebounced) {
                    scroller.updateDebounced();
                }
            }
        }
    }

    /**
     * Callback when component is disabled
     * Also called during destroy
     */
    disable() {
        if (super.disable()) {
            uiEventQueue.remove(uiEventQueue.QUEUE_RESET, this.resetStyles);
            uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);
            uiEventQueue.remove(uiEventQueue.QUEUE_APPLY, this.updateStyles);
            this.resetStyles();
        }
    }

    /**
     * Calculate constraints
     * @protected
     */
    updateConstraints () {
        const winHeight = window.innerHeight;
        const height = this.$container.get(0).scrollHeight;
        const offset = winHeight - height;

        if (USE_SMOOTH_SCROLL) {
            const targetRect = this.$stickyTarget.pageOffset();
            const containerRect = this.$container.pageOffset();
            const paddings = getPadding(this.$stickyTarget);

            // We move it up so that target and element starts in same place
            const moveDistance = containerRect.top - targetRect.top - paddings[0];

            this.constraints = {
                moveDistance,
                offset,
                inverseOffset: -offset + paddings[0] + paddings[2],
            };
        } else {
            this.constraints = {
                offset
            };
        }

        this.updateStyles();
    }

    /**
     * Update styles
     * @protected
     */
    updateStyles() {
        const { moveDistance, offset, inverseOffset } = this.constraints;

        if (USE_SMOOTH_SCROLL) {
            // Smooth scroll offset is using data attribute
            this.$container.attr('data-scroll-offset', `${inverseOffset}, ${offset}`);
            this.$container.css({
                position: 'relative',
                top: `${-roundByDPR(moveDistance)}px`,
            });
        } else {
            // Native CSS
            this.$container.css('top', `${offset}px`);
        }
    }

    /**
     * Reset styles
     * @protected
     */
    resetStyles() {
        if (USE_SMOOTH_SCROLL) {
            // Smooth scroll offset is using data attribute
            this.$container.removeAttr('data-scroll-offset');
            this.$container.css('top', '');
        } else {
            // Native CSS
            this.$container.css('top', '');
        }
    }
}

$.fn.stickyBottom = createPlugin(StickyBottom);
$.fn.stickyBottom.source = StickyBottom;
