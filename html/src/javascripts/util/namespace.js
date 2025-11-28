// guid counter
let UID = 0;

/**
 * jQuery plugin to get namespace for element
 *
 * @returns {string} String
 */
$.fn.namespace = function () {
    return this.data('ns') || this.data('ns', namespace()).data('ns');
};

/**
 * Generate non-random string
 *
 * Each generated string is unique only for single page and may
 * change for same call after page reload
 *
 * @returns {string} String
 */
export default function namespace() {
    return `ns${UID++}`;
}
