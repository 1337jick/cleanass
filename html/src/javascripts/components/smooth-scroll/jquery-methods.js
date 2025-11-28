import $ from 'common/jquery';
import 'util/jquery/scroll-parent';
import USE_CUSTOM_SCROLLER from 'components/smooth-scroll/use-smooth-scroll';
import { getTranslate } from 'util/css/get-translate';
import { getElementScrollPosition } from 'util/css/get-element-scroll-position';
import 'util/jquery/scroll-mobile';

/**
 * Overwrite native jQuery scrollTop
 */
$.fn.scrollTopOriginal = $.fn.scrollTop;

/**
 * Set / get scroll position
 *
 * @param {number} [scrollY] Scroll position
 * @returns {number} Scroll position
 */
$.fn.scrollTop = function (scrollY = null) {
    const instance = $(window).data('smooth-scroll');

    if (instance && instance.custom && instance.isScrollableContent(this)) {
        return instance.scrollTop(scrollY, this);
    } else if (typeof scrollY === 'number') {
        if (instance && instance.custom) {
            // Element is not scrollable at the moment,
            // some other element has taken over the scrolling. Just save new position
            this.data('smooth-scroll-last-scroll', scrollY);
            return this.scrollTopOriginal(scrollY);
        } else {
            return this.scrollTarget().scrollTopOriginal(scrollY);
        }
    } else {
        // If previously element was scrollable content then there is scroll position value
        const savedScroll = this.data('smooth-scroll-last-scroll');
        if (savedScroll === 0 || savedScroll) {
            return savedScroll;
        } else {
            return this.scrollTarget().scrollTopOriginal();
        }
    }
};

$.fn.scrollTopInstant = function (scrollY = null) {
    const instance = $(window).data('smooth-scroll');

    if (typeof scrollY === 'number' && !(instance && instance.custom && instance.isScrollableContent(this))) {
        if (this.get(0) === window) {
            const $scrollable = $(window).scrollTarget();
            $scrollable.get(0).style.scrollBehavior = 'initial';
            $scrollable.scrollTopOriginal(scrollY);
            $scrollable.get(0).style.scrollBehavior = '';
        } else {
            this.css('scrollBehavior', 'initial');
            this.scrollTopOriginal(scrollY);
            this.css('scrollBehavior', '');
        }
    } else {
        return this.scrollTop(scrollY);
    }
};

$.fn.scrollLeftInstant = function (scrollX = null) {
    const instance = $(window).data('smooth-scroll');

    if (typeof scrollX === 'number' && !(instance && instance.custom && instance.isScrollableContent(this))) {
        if (this.get(0) === window) {
            const $scrollable = $(window).scrollTarget();
            $scrollable.get(0).style.scrollBehavior = 'initial';
            $scrollable.scrollLeft(scrollX);
            $scrollable.get(0).style.scrollBehavior = '';
        } else {
            this.css('scrollBehavior', 'initial');
            this.scrollLeft(scrollX);
            this.css('scrollBehavior', '');
        }
    } else {
        return this.scrollLeft(scrollX);
    }
};

/**
 * Scroll to position with animation
 *
 * @param {number} scrollY Scroll position
 */
$.fn.scrollTo = function (scrollY) {
    const instance = $(window).data('smooth-scroll');

    if (instance && instance.custom && instance.isScrollableContent(this)) {
        return instance.scrollTo(scrollY);
    } else {
        return this.scrollTarget().scrollTopOriginal(scrollY);
    }
};

/**
 * Scroll to element
 *
 * @param {HTMLElement} element HTML Element
 * @param {number} [offset=0] Offset in pixels
 * @param {boolean} [animated=true] Use animation
 */
$.fn.scrollToElement = function (element, offset = 0, animated = true) {
    const instance = $(window).data('smooth-scroll');
    const $element = $(element);
    const $parent = $element.scrollParent();

    if (instance && instance.custom) {
        if (instance.isScrollableContent(this)) {
            if (animated) {
                $parent.scrollToAnimated($element, offset);
            } else {
                instance.scrollToElement($element, offset, animated);
            }
        } else {
            // This element is not scrollable at the moment, some other element
            // has taken over the scrolling. Just save new position
            this.data('smooth-scroll-last-scroll', getElementScrollPosition($element, offset));
        }
    } else {
        // Native scrolling
        if (animated) {
            $parent.scrollToAnimated($element, offset);
        } else {
            $parent.css('scroll-behavior', 'initial');
            $parent
                .stop()
                .scrollTop(getElementScrollPosition($element, offset));

            requestAnimationFrame(() => {
                $parent.css('scroll-behavior', '');
            });
        }
    }
};

/**
 * Scroll element into view
 *
 * @param {object} [margins] Margins from viewport
 * @param {number} [margins.top] Top margin from viewport
 * @param {number} [margins.bottom] Bottom margin from viewport
 */
$.fn.scrollIntoView = function (margins = null) {
    const $elements = $(this);
    let $element;

    for (let i = 0; i < $elements.length; i++) {
        if ($elements[i].offsetParent) {
            $element = $elements.eq(i);
            break;
        }
    }

    if ($element) {
        const $parent = $element.scrollParent();
        const contentBox = $element.get(0).getBoundingClientRect();
        const marginTop = margins && 'top' in margins ? margins.top : 20;
        const marginBottom = margins && 'bottom' in margins ? margins.bottom : 20;
        const scroll = $parent.scrollTop();

        const contentPosition = {
            top: scroll + contentBox.top - marginTop,
            bottom: scroll + contentBox.top + marginBottom,
        };

        const viewportPosition = {
            top: scroll,
            bottom: scroll + window.innerHeight,
        };

        if (scroll !== contentPosition.top && (contentPosition.top < viewportPosition.top || contentPosition.bottom > viewportPosition.bottom)) {
            $parent.scrollToAnimated(contentPosition.top);
        }
    }
};

/**
 * Element view offset relative to the page
 */
$.fn.pageOffset = function () {
    const instance = $(window).data('smooth-scroll');
    const $element = $(this);

    // Developer friendly error
    if (!$element.length) {
        // eslint-disable-next-line
        throw new Error("Can't read element position for non-existing element");
    }

    const rect = $element.get(0).getBoundingClientRect();

    // Adjust using sticky slider offset
    const $stickySlider = $element.closest('[data-sticky-slider-content-ready]');
    let stickySliderTranslate = { x: 0, y: 0 };

    // Offset
    const offset = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,

        scrollLeft: rect.left,
        scrollTop: rect.top,
        scrollWidth: rect.width,
        scrollHeight: rect.height,

        scrollViewportSize: window.innerHeight,
        scrollViewportNatural: true,
    };

    // Adjust using sticky slider offset
    if ($stickySlider.length) {
        stickySliderTranslate = getTranslate($stickySlider);

        // Convert horizontal position into vertical
        const sliderRect = $stickySlider.get(0).getBoundingClientRect();
        const diff = {
            x: rect.left - sliderRect.left,
            y: rect.top - sliderRect.top,
        };

        offset.left -= stickySliderTranslate.x;
        offset.top -= stickySliderTranslate.y;

        // Set values when we need to know element position for scroll, eg. used in parallax
        // offset.scrollLeft = offset.left - diff.x;
        // offset.scrollTop = offset.top + diff.x;
        offset.scrollLeft = sliderRect.left - stickySliderTranslate.x + diff.y;
        offset.scrollTop = sliderRect.top - stickySliderTranslate.y + diff.x;
        offset.scrollWidth = offset.height;
        offset.scrollHeight = offset.width;

        offset.scrollViewportSize = window.innerWidth;
        offset.scrollViewportNatural = false;
    }

    // Adjust using parallax offset
    // [data-scroll-sticky], [data-scroll-section] elements move using transform, that means that
    // transform wasn't from parallax, but from sticky and we can ignore then because they already
    // are used in calculation below
    $element
        .parents('[data-plugin~="parallax"]')
        .not(instance && instance.custom ? '[data-scroll-sticky], [data-scroll-section], [data-scroll-section-id]' : 'null')
        .each((_, parallax) => {
            const translate = getTranslate(parallax);
            offset.top -= translate.y;
            offset.scrollTop -= translate.y;
        });

    if (instance && instance.custom) {
        const $section = $element.closest('[data-scroll-section], [data-scroll-section-id]');

        // Adjust using section offset
        const translate = getTranslate($section.length ? $section : $element);

        offset.left -= translate.x;
        offset.top -= translate.y;
        offset.scrollLeft -= translate.x;
        offset.scrollTop -= translate.y;

        // Adjust using sticky offset
        const $sticky = $element.closest('[data-scroll-sticky]');

        if ($sticky.length) {
            const stickyTranslate = getTranslate($sticky);

            offset.left -= stickyTranslate.x;
            offset.top -= stickyTranslate.y;
            offset.scrollLeft -= stickyTranslate.x;
            offset.scrollTop -= stickyTranslate.y;
        }
    } else {
        const $scrollParent = $element.scrollParent();

        // Find if inside "fixed"
        let isInsideFixed = false;
        let $parent = $element;

        while ($parent.length && !$parent.is('body, .section, .js-page-content-wrapper') && !$parent.is($scrollParent)) {
            if ($parent.css('position') === 'fixed') {
                isInsideFixed = true;
                break;
            }
            $parent = $parent.parent();
        }

        // If it's inside fixed then position is calculated relative to viewport
        // but if it's not then we need to adjust relative to scroll parent
        let scrollLeft = $scrollParent.scrollLeft();
        let scrollTop = $scrollParent.scrollTop();

        if (isInsideFixed) {
            // Adjust for mobile over-scroll
            scrollLeft = Math.min(0, scrollLeft);
            scrollTop = Math.min(0, scrollTop);
        }

        offset.left += scrollLeft;
        offset.top += scrollTop;
        offset.scrollLeft += scrollLeft;
        offset.scrollTop += scrollTop;

        // Adjust using sticky offset
        const $sticky = $element.closest('[data-scroll-sticky]');

        if ($sticky.length && $sticky.css('position') === 'sticky' && $sticky.css('top') !== 'auto') {
            const $parent = $sticky.parent();
            const stickyOffset = $sticky.get(0).getBoundingClientRect().top - $parent.get(0).getBoundingClientRect().top;

            offset.top -= stickyOffset;
            offset.scrollTop -= stickyOffset;
        }
    }

    return offset;
};

/**
 * Returns true if custom scroll is being used on the page
 *
 * @returns {boolean} True if custom scroll is being used, otherwise false
 */
$.isCustomScroll = function () {
    const instance = $(window).data('smooth-scroll');

    if (instance) {
        return !!instance.custom;
    } else {
        // Smooth scroll is not initialized yet, check if it will be used
        if ($.fn.scroller && USE_CUSTOM_SCROLLER) {
            const smoothScrollDisabled = $('.js-page-content').data('smoothScrollerDisabled');
            return !smoothScrollDisabled;
        } else {
            return false;
        }
    }
};
