import imagePictureMediaQuery from 'util/template/image/picture-media-query';

/**
 * Returns image media query used in 'sizes' attribute
 *
 * @param {string} query Query name
 * @param {string} size Size name
 * @returns {string} Media query string
 */
export default function imagePictureSize(query, size) {
    return imagePictureMediaQuery(query).split(',').join(` ${size},`) + ` ${size}`;
}
