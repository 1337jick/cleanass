import $ from 'common/jquery';

/**
 * Returns whether or not selector is a valid CSS selector
 *
 * @param {string} selector CSS selector
 * @returns {boolean} True if selector is valid, otherwise false
 */
export default function isValidSelector(selector) {
    if (typeof selector !== 'string' || !selector || selector === '#') {
        return false;
    }
    try {
        // Invalid selector will throw an error
        return !!$(selector);
    } catch (err) {
        return false;
    }
}
