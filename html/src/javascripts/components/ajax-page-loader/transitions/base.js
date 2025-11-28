/* eslint-disable no-unused-vars */
import $ from 'common/jquery';
import barba from '@barba/core';
import freezeContent from '../utils/freeze-content';

import { CUSTOM_TRANSITION_ATTRIBUTE, DEFAULT_TRANSITION } from 'config/ajax-page-loader';

/*
 * Base transition, all other transitions should extend this one
 * We need to define all lifecycle methods, otherwise they are not executed for plugins or hooks
 */
export default {
    name: 'base',

    // Configuration
    config: {
        // Preserve scroll between pages
        preserveScroll: false,

        // Preserve stylesheets between pages, don't remove old ones
        preserveStylesheets: false,
    },

    // Browser first load
    beforeOnce(data) {},
    once(data) {},
    afterOnce(data) {},

    // Before everything
    before(data) {
        // Prevent scrollable from being updated twice with same values
        data.scrollableUpdated = false;
    },

    // Leave
    beforeLeave(data) {
        if (this.config.preserveStylesheets) {
            data.preserveStylesheets = true;
        }
    },

    leave(data) {},
    afterLeave(data) {},

    // Enter
    beforeEnter(data) {
        // Save scroll position
        this.bodyScrollPosition = 0;

        if (this.config.preserveScroll) {
            this.bodyScrollPosition = $(window).scrollTop();
        }

        // Prevent old content from moving
        freezeContent(data.current.container);

        // Show scrollbars if they are needed since in modal they are hidden
        $('html').removeClass('with-modal');

        // Move new content over the main (previous) content
        const $nextContainer = $(data.next.container);
        $nextContainer.addClass('page-transition-content');

        if (this.config.preserveScroll) {
            $nextContainer.css('margin-top', `${-this.bodyScrollPosition}px`);
        }
    },
    enter(data) {},
    afterEnter(data) {},

    // After everything
    after(data) {
        // Overwrite to use jQuery .remove() instead of native DOM,
        // otherwise it's not possible for jQuery to know when elements are removed
        $(data.current.container).remove();
        $(data.next.container).removeClass('page-transition-content').css('margin-top', '');

        this.afterUpdateScrollable(data);
    },

    /**
     * Reset scrollable content
     */
    afterUpdateScrollable(data) {
        if (data.scrollableUpdated) return;
        data.scrollableUpdated = true;

        // Disable old smooth scroller content
        if ($.fn.scroller) {
            const $scrollable = $(data.current.container).find('.js-page-content-wrapper').addBack('.js-page-content-wrapper');
            $('body').scroller('unsetScrollableContent', $scrollable);
        }

        // If used 'back' button then restore scroll position
        if (!this.config.preserveScroll && data.trigger === 'back' && barba.history.current) {
            this.bodyScrollPosition = barba.history.current.scroll.y;
        }

        // Reset content
        $(data.next.container).css('margin-top', '');

        // Set new smooth scroller content and scroll
        if ($.fn.scroller) {
            const $scrollable = $(data.next.container).find('.js-page-content-wrapper').addBack('.js-page-content-wrapper');
            $('body').scroller('setScrollableContent', $scrollable, { autoScroll: false });

            // If on previous page scrollable content was modal, then re-enable scroll
            $('body').scroller('setDisabled', false);
        }

        // Scroll to previous position or top
        setTimeout(() => {
            $(window).scrollTop(this.bodyScrollPosition || 0);
        }, 16);
    },

    /**
     * Extend base transition class
     * Use to reduce boilerplate
     *
     * @param {object} subclass
     * @returns {object} subclass
     */
    extend(subclass) {
        const extended = Object.assign({}, this, subclass);
        extended.from = Object.assign({}, extended.from || {});
        extended.from.custom = ({ trigger }) => {
            return this.isLinkTransitionMatching(trigger, subclass.name);
        };

        // Add to barba transition store
        if (barba.transitions && barba.transitions.store) {
            // Barba already initialized
            barba.transitions.store.add('transition', extended);
        } else {
            barba.transitionsWaiting = barba.transitionsWaiting || [];
            barba.transitionsWaiting.push(extended);
        }

        return extended;
    },

    /**
     * Returns true if link transition attribute matching name
     *
     * @param {HTMLElement} trigger Link element
     * @param {string} name Transition name
     */
    isLinkTransitionMatching(trigger, name) {
        if (trigger instanceof HTMLElement) {
            const transition = $(trigger).attr(CUSTOM_TRANSITION_ATTRIBUTE);
            if (transition && transition === name) {
                // Link has custom attribute, it matched
                return true;
            } else if (!transition && name === DEFAULT_TRANSITION) {
                // Link doesn't have custom attribute, transition is default one
                return true;
            } else if (!transition && !DEFAULT_TRANSITION) {
                // Links doesn't have custom attribute and there is no default transition
                // so mark all transitions as "valid"
                return true;
            } else {
                return false;
            }
        } else {
            // Browser back, forward button was used or page was changed programmatically
            return true;
        }
    },
};
