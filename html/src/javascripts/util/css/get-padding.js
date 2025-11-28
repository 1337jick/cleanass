import { getCSSProperty } from 'util/css/get-scroll-padding-margin';

/**
 * Get padding
 * Padding can only be positive number
 *
 * @param {HTMLElement, JQuery} element Element
 * @returns {array} List of padding values
 */
export function getPadding(element) {
    return getCSSProperty(element, 'padding').map((v) => Math.max(0, v));
}
