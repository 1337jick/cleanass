import { imageURIString } from 'util/template/image/uri-string';

/**
 * Returns image source HTML tag
 * Implementation matches html/src/html/macros/image/image-picture-source.twig
 *
 * @param {string|object} source Image source
 * @param {string} media Media query
 * @param {string} type Image type
 * @returns {string} HTML
 */
export default function lazyPictureSource(source, media, type) {
    let html = '<source';

    html += ` srcset="${imageURIString(source)}"`;

    if (typeof media === 'string' && media.trim()) {
        html += ` media="${media.trim()}"`;
    }
    if (type) {
        html += ` type="${type}"`;
    }

    html += '>';
    return html;
}
