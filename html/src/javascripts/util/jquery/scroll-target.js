import detect from 'util/detect';

/**
 * Checks if element is window, document or other scrollable element on mobile
 * and returns actual scrollable element
 *
 * @param {jQuery} element Element
 * @returns {jQuery} Element which is actually scrollable
 */
export function isMobileScrollableElement (element) {
    return !detect.hasHoverSupport() && (element === window || element === document || element === document.documentElement);
}

/**
 * Returns element which is actually scrollable
 * On mobile neither document nor window is scrollable
 *
 * @param {jQuery} $self Element
 * @returns {jQuery} Element which is actually scrollable
 */
export function getActualScrollableElement ($element) {
    return $element.map((_index, element) => {
        if (isMobileScrollableElement(element)) {
            // To prevent toolbar from being hidden on mobile we use a trick which changes scrollable element from document/body
            // to the inner element
            return document.querySelector('.js-page-content-wrapper');
        } else {
            return element;
        }
    });
}

$.fn.scrollTarget = function () {
    return getActualScrollableElement(this);
};
