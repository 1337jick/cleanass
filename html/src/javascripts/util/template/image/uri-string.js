import escape from 'lodash/escape';

/**
 * Returns image url
 *
 * @param {string|object} source Source parameter
 * @param {boolean} forSrcset Value is used in srcset
 * @returns {string} Image URL
 */
export function imageURIString(source, forSrcset = false) {
    // '...url...'
    let src = source;

    // {'src': '...url...', 'width': ..., 'height': ...}
    if (src && src.src) {
        src = src.src;
    }

    if (src && typeof src === 'object') {
        let multiResolutionSrc = '';
        let first = false;

        for (let srcResolution in src) {
            const srcUrl = src[srcResolution];

            if (Object.keys(src).length === 1) {
                // Single image, don't add resolution
                multiResolutionSrc = srcUrl;

                if (forSrcset) {
                    multiResolutionSrc = `${multiResolutionSrc} 1w`;
                }
            } else {
                if (first) {
                    multiResolutionSrc = `${srcUrl} ${srcResolution}`;
                } else {
                    multiResolutionSrc = `${multiResolutionSrc}, ${srcUrl} ${srcResolution}`;
                }
            }

            first = false;
        }

        src = multiResolutionSrc;
    } else {
        if (forSrcset) {
            src = `${src} 1w`;
        }
    }

    return escape(src);
}

/**
 * Returns image url, fallback or older browsers which don't support multi resolution
 * urls
 *
 * @param {string|object} source Source parameter
 * @returns {string} Image URL
 */
export function imageURIStringFallback(source) {
    // '...url...'
    let src = source;

    // {'src': '...url...', 'width': ..., 'height': ...}
    if (src && src.src) {
        src = src.src;
    }

    if (src && typeof src === 'object') {
        let multiResolutionSrc = '';

        for (let srcResolution in src) {
            const srcUrl = src[srcResolution];

            if (srcResolution == '1x' || !multiResolutionSrc) {
                multiResolutionSrc = srcUrl;
            }
        }

        src = multiResolutionSrc;
    }

    return escape(src);
}

/**
 * Outputs "src" for single source image and srcset for multisource image
 */
export function imageSrcSrcsetAttr(source) {
    // '...url...'
    let src = source;

    // {'src': '...url...', 'width': ..., 'height': ...}
    if (src && src.src) {
        src = src.src;
    }

    // {'src': {'2x': '...url...', '1x': '...url...'}
    const isMultiAttr = src && typeof src === 'object' && Object.keys(src).length > 1;

    if (isMultiAttr) {
        return 'srcset';
    } else {
        return 'src';
    }
}
