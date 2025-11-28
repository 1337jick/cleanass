import $ from 'common/jquery';
import { getScrollPadding, getScrollMargin } from 'util/css/get-scroll-padding-margin';

/**
 * Get scroll position of the element where browser
 * would need to scroll for user to see this element
 *
 * @param {HTMLElement|jQuery} element Element
 * @param {number} [offset=0] Scroll offset
 * @returns {number} Scroll position
 */
export function getElementScrollPosition (element, offset=0) {
    const $element = $(element);
    const scrollPadding = getScrollPadding($element)[0];
    const scrollMargin = getScrollMargin($element)[0];
    const scrollY = $element.pageOffset().top + (offset || 0) + scrollPadding - scrollMargin;
    let headerAdjustment = 0;

    // Adjust for expanded heading so that heading doesn't cover the element we scrolled to
    const $scrollParent = $element.scrollParent();

    if ($scrollParent.get(0) === window) {
        const $header = $('.header').eq(0);

        if ($header.length) {
            if (!$header.hasClass('header--sticky')) {
                // Not sticky, header is always visible
                headerAdjustment = -$header.height();
            } else if (scrollY < $scrollParent.scrollTop()) {
                // Viewport will scroll up and header will become visible
                headerAdjustment = -$header.height();
            }
        }
    }

    return scrollY + headerAdjustment;
}
