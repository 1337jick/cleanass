import $ from 'common/jquery';

/**
 * Fill all 4 padding/margin values
 * In CSS padding or margin can be specified as one, two, three or four values
 *
 * @param {array} values Values
 * @returns {array} Values
 * @protected
 */
function fillValues(values) {
    const filled = [].concat(values);

    for (let i = filled.length; i < 4; i++) {
        filled.push(filled.length === 1 ? filled[0] : filled[i % 2]);
    }

    return filled;
}

/**
 * Returns CSS padding/margin or related property value
 *
 * @param {HTMLElement, JQuery} element Element
 * @param {string} property CSS property name
 * @returns {array} List of values
 */
export function getCSSProperty(element, property) {
    const cssPadding = ($(element).css(property) || '').trim();
    const values = cssPadding.split(/\s+/).map((value) => parseFloat(value) || 0);

    return fillValues(values);
}

/**
 * Get scroll padding
 * Scroll padding can only be positive number
 *
 * @param {HTMLElement, JQuery} element Element
 * @returns {array} List of scroll padding values
 */
export function getScrollPadding(element) {
    return getCSSProperty(element, 'scroll-padding').map((v) => Math.max(0, v));
}

/**
 * Get scroll margin
 *
 * @param {HTMLElement, JQuery} element Element
 * @returns {array} List of scroll margin values
 */
export function getScrollMargin(element) {
    return getCSSProperty(element, 'scroll-margin');
}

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
