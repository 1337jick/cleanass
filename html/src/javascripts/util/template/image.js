import escape from 'lodash/escape';
import omit from 'lodash/omit';
import each from 'lodash/each';

import { imageURIString, imageURIStringFallback, imageSrcSrcsetAttr } from 'util/template/image/uri-string';
import htmlAttributes from 'util/template/image/html-attributes';
import imagePictureType from 'util/template/image/picture-type';
import imagePictureMediaQuery from 'util/template/image/picture-media-query';
import lazyPictureSource from 'util/template/image/picture-source';
import imagePictureSizeOriginal from 'util/template/image/picture-sizes';

/**
 * Lazy picture
 * Implementation matches html/src/html/macros/image.twig lazyPicture macro
 *
 * @param {string|object} src Image source
 * @param {object} [attrs={}] Attributes and options
 * @returns {string} HTML
 */
export function lazyPicture(src, attrs = {}) {
    if (!src) return '';

    const lazy = 'lazy' in attrs ? attrs.lazy : true;
    const plugins = 'lazy ' + (attrs['data-plugin'] || '');

    // Width / height
    let width = false;
    let height = false;
    let aspectRatio = '';

    let html = `<picture
            class="${escape(attrs.class || '')}"
            ${htmlAttributes(omit(attrs, ['class', 'img', 'alt', 'lazy', 'width', 'height', 'data-plugin']))}

            data-plugin="${escape(plugins)}"
            draggable="false"
    `;

    html += '>';

    let baseSrc = src;
    let baseSrcURI = baseSrc;

    if (src.fallback || src.xs || src.sm || src.md || src.lg || src.xl || src.xxl || src.xxxl) {
        // Responsive images
        baseSrc = src.fallback || src.xs || src.sm || src.md || src.lg || src.xl || src.xxl || src.xxxl;
        baseSrcURI = baseSrc;

        const queries = ['xxxl', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs'];
        const queriesReverse = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'xxxl', 'xxxxl'];
        const types = ['webp', 'avif', 'apng', 'jpg', 'png', 'gif', 'svg'];

        each(types, (type) => {
            if (baseSrc[type]) {
                baseSrcURI = baseSrc[type];
            } else if (baseSrc.src && baseSrc.src[type]) {
                baseSrcURI = {
                    width: baseSrc.width || null,
                    height: baseSrc.height || null,
                    src: baseSrc.src[type],
                };
            }
        });

        each(queriesReverse, (query) => {
            if (src[query] && src[query].width && src[query].height) {
                width = src[query].width;
                height = src[query].height;

                if (aspectRatio) {
                    aspectRatio = `var(--${query}, auto ${width} / ${height}) var(--n-${query}, ${aspectRatio})`;
                } else {
                    aspectRatio = `auto ${width} / ${height}`;
                }
            }
        });

        each(queries, (query) => {
            if (src[query] && src[query] !== baseSrcURI) {
                let withTypes = false;
                let withSrcTypeObject = false;

                each(types, (type) => {
                    if (src[query][type]) {
                        withTypes = true;
                    } else if (src[query].src && src[query].src[type]) {
                        withTypes = true;
                        withSrcTypeObject = true;
                    }
                });

                if (withTypes) {
                    if (withSrcTypeObject) {
                        each(types, (type) => {
                            if (src[query].src[type]) {
                                const srcTypeObject = {
                                    src: src[query].src[type],
                                };

                                html += lazyPictureSource(srcTypeObject, imagePictureMediaQuery(query), imagePictureType(type));
                            }
                        });
                    } else {
                        each(types, (type) => {
                            if (src[query].src[type]) {
                                html += lazyPictureSource(src[query].src[type], imagePictureMediaQuery(query), imagePictureType(type));
                            }
                        });
                    }
                } else {
                    html += lazyPictureSource(src[query], imagePictureMediaQuery(query), null);
                }
            }
        });
    }

    html += `<img draggable="false" ${lazy ? 'loading="lazy"' : ''}`;

    // Use 'srcset' if there are 'sizes', for validation
    let srcAttr = imageSrcSrcsetAttr(baseSrcURI);

    if (attrs.img && attrs.img.sizes) {
        srcAttr = 'srcset';
        delete attrs.img.sizes;
    }

    if (srcAttr === 'srcset') {
        // Fallback "src" attribute for HTML validation
        html += ` src="${imageURIStringFallback(baseSrcURI)}"`;
        html += ` srcset="${imageURIString(baseSrcURI, true)}"`;
    } else {
        html += ` src="${imageURIString(baseSrcURI)}"`;
    }

    if (!attrs.img || !attrs.img.alt) {
        if (attrs.alt) {
            html += ` alt="${escape(attrs.alt)}"`;
        } else {
            html += ' alt=""';
        }
    }

    if (aspectRatio) {
        html += ` style="--aspect-ratio: ${aspectRatio}"`;
    } else if (attrs.width && attrs.height) {
        html += ` style="--aspect-ratio: auto ${attrs.width} / ${attrs.height}"`;
    }

    if (attrs.img) {
        html += htmlAttributes(attrs.img);
    }

    html += '></picture>';

    return html;
}

/**
 * Lazy image
 * Implementation matches html/src/html/macros/image.twig lazyImage macro
 *
 * @param {string|object} src Image source
 * @param {object} [attrs={}] Attributes and options
 * @returns {string} HTML
 */
export function lazyImage(src, attrs = {}) {
    if (!src) return '';

    const lazy = 'lazy' in attrs ? attrs.lazy : true;
    const plugins = 'lazy ' + (attrs['data-plugin'] || '');

    let html = `<img
            class="${escape(attrs.class || '')}"
            ${!('alt' in attrs) ? 'alt=""' : ''}
            draggable="false"
            data-plugin="${escape(plugins)}"
            ${lazy ? 'loading="lazy"' : ''}
            ${htmlAttributes(omit(attrs, ['class', 'lazy', 'data-plugin']))}
    `;

    if (attrs.width && attrs.height) {
        html += ` style="--aspect-ratio: auto ${attrs.width} / ${attrs.height}"`;
    }

    if (src && typeof src === 'object') {
        html += ` srcset="${imageURIString(src)}}"`;
        html += ` src="${imageURIStringFallback(src)}}"`;
    } else {
        html += ` src="${imageURIString(src)}"`;
    }

    return html + '>';
}

/**
 * Picture without lazy loading
 * Implementation matches html/src/html/macros/image.twig lazyPicture macro
 *
 * @param {string|object} src Image source
 * @param {object} [attrs={}] Attributes and options
 * @returns {string} HTML
 */
export function picture(src, attrs) {
    if (!src) return '';

    const newAttrs = $.extend({}, attrs || {}, {
        lazy: false,
    });

    return lazyPicture(src, newAttrs);
}

/**
 * Image without lazy loading
 * Implementation matches html/src/html/macros/image.twig lazyImage macro
 *
 * @param {string|object} src Image source
 * @param {object} [attrs={}] Attributes and options
 * @returns {string} HTML
 */
export function image(src, attrs) {
    if (!src) return '';

    const newAttrs = $.extend({}, attrs || {}, {
        lazy: false,
    });

    return lazyImage(src, newAttrs);
}

/**
 * Returns image media query used in 'sizes' attribute
 *
 * @param {string} query Query name
 * @param {string} size Size name
 * @returns {string} Media query string
 */
export function imagePictureSize(query, size) {
    return imagePictureSizeOriginal(query, size);
}
