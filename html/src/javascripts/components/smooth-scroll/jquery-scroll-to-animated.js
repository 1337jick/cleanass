import $ from 'common/jquery';
import { getElementScrollPosition } from 'util/css/get-element-scroll-position';
import { USE_SCROLL_OVERLAY } from 'config/smooth-scroll';

let $overlay = null;

function getOverlay() {
    if (!$overlay) {
        $overlay = $('<div class="page-overlay is-hidden" />').appendTo('body');
    }
    return $overlay;
}
function showOverlay(callback) {
    getOverlay().transitionstop(($overlay) => {
        $overlay.transition('fade-in', callback);
    });
}
function hideOverlay() {
    getOverlay().transitionstop(($overlay) => {
        $overlay.transition('fade-out');
    });
}

/**
 * Scroll to element
 * If distance which needs to be scrolled is large, then show overlay and
 * scroll instantly
 */
$.fn.scrollToAnimated = function (target, offset = 0) {
    const scrollTop = $(this).scrollTop();
    let scrollTopTarget = 0;
    let useOverlay = false;
    let viewportHeight = window.innerHeight;

    if (typeof target === 'number') {
        scrollTopTarget = target + offset;
    } else if (target instanceof $) {
        viewportHeight = target.pageOffset().scrollViewportSize;
        scrollTopTarget = getElementScrollPosition(target);
    }

    // Use overlay only if distance exceeds 200svh
    useOverlay = USE_SCROLL_OVERLAY && Math.abs(scrollTop - scrollTopTarget) > viewportHeight * 2;

    if (useOverlay) {
        showOverlay(() => {
            $(this).scrollTopInstant(scrollTopTarget);
            hideOverlay();
        });
    } else {
        $(this).scrollTo(scrollTopTarget);
    }
};
