import responsive from 'util/responsive';

/**
 * Returns image media query
 *
 * @param {string} query Query name
 * @returns {string} Media query string
 */
export default function imagePictureMediaQuery(query) {
    return responsive.getCSSQuery(`${query}-up`);
}
