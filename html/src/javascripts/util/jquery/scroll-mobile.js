import { isMobileScrollableElement } from 'util/jquery/scroll-target';

/**
 * Overwrite native jQuery .on and .onpassive methods for scroll
 * on mobile.
 *
 * On mobile to prevent toolbar from being hidden we use a trick which changes scrollable element
 * from document/body to the inner element
 */
$.fn.onOriginal = $.fn.on;
$.fn.onPassiveOriginal = $.fn.onpassive;

$.fn.on = function (events, selector, data, callback) {
    const eventsSplit = events.split(' ');
    const scrollEvents = eventsSplit.filter((event) => event === 'scroll' || event.startsWith('scroll.'));
    const nonScrollEvents = eventsSplit.filter((event) => event !== 'scroll' && !event.startsWith('scroll.'));

    if (scrollEvents.length) {
        this.each((_index, element) => {
            if (scrollEvents.length && isMobileScrollableElement(element)) {
                $(element).scrollTarget().onOriginal(scrollEvents.join(' '), selector, data, callback);

                if (nonScrollEvents.length) {
                    $(this).onOriginal(nonScrollEvents.join(' '), selector, data, callback);
                }
            } else {
                $(this).onOriginal(events, selector, data, callback);
            }
        });
    } else {
        this.onOriginal(events, selector, data, callback);
    }

    return this;
};

$.fn.onpassive = function (events, selector, data, callback) {
    const eventsSplit = events.split(' ');
    const scrollEvents = eventsSplit.filter((event) => event === 'scroll' || event.startsWith('scroll.'));
    const nonScrollEvents = eventsSplit.filter((event) => event !== 'scroll' && !event.startsWith('scroll.'));

    if (scrollEvents.length) {
        this.each((_index, element) => {
            if (scrollEvents.length && isMobileScrollableElement(element)) {
                $(element).scrollTarget().onPassiveOriginal(scrollEvents.join(' '), selector, data, callback);

                if (nonScrollEvents.length) {
                    $(this).onPassiveOriginal(nonScrollEvents.join(' '), selector, data, callback);
                }
            } else {
                $(this).onPassiveOriginal(events, selector, data, callback);
            }
        });
    } else {
        this.onPassiveOriginal(events, selector, data, callback);
    }

    return this;
};
