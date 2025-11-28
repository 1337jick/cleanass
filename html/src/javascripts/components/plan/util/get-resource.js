import responsive from 'util/responsive';
import isValidSelector from 'util/jquery/is-valid-selector';
import { picture } from 'util/template/image';

/**
 * Returns url matching breakpoint in source object
 *
 * @param {object} source Source object
 * @returns {string|null} URL or null if not found
 */
function getSourceFromObject (source) {
    const breakpoint = Object.keys(source).reverse().find((breakpoint) => {
        return responsive.matches(`${ breakpoint }-up`);
    });

    return breakpoint ? source[breakpoint] : null;
}

/**
 * Load an SVG file
 *
 * @param {string} url URL
 * @returns {Promise} DOM element
 */
function loadSVG (url) {
    // Load SVG and convert to DOM element
    return $.ajax(url, {
        'dataType': 'text'
    }).then((response) => {
        // Add random text to the SVG to prevent stylesheets from being removed
        // by ajax page loader if current and next pages contain the same SVG
        response = response.replace(/(<style.*>)/g, '$1/*' + Math.random() + '*/');

        return $(response).filter('svg');
    });
}

/**
 * Preload image
 *
 * @param {object} url Image URL
 * @returns {Promise} URL of the preloaded image
 */
function loadImage (url) {
    // Preload image
    return new Promise((resolve, reject) => {
        const image = document.createElement('img');
        image.onload = () => resolve($(image));
        image.onerror = () => reject();
        image.src = url;
    });
}

/**
 * Preload current image and return picture
 *
 * @param {object} source List of image urls, keys are breakpoint names
 * @returns {Promise|null} Promise which is resolved with picture element or null if there is no matching image
 */
function loadPicture (source) {
    const url = getSourceFromObject(source);

    if (url) {
        return loadImage(url).then(() => {
            // Convert object into <picture> element
            return $(picture(source));
        });
    } else {
        return null;
    }
}

/**
 * Returns resource
 *
 * @param {string|object} source URL, CSS selector or an object { breakpointName: URL or CSS selectors }
 * @returns {Promise} Promise which resolves to resource, either a DOM element or a preloaded image URL
 */
export function getResource (source, type) {
    if (source instanceof HTMLElement || source instanceof $) {
        return Promise.resolve($(source));
    } else if (typeof source === 'string') {
        if (isValidSelector(source)) {
            // CSS selector
            return $(source);
        } else {
            // Single URL
            if (type === 'svg') {
                return loadSVG(source);
            } else {
                return loadImage(source);
            }
        }
    } else if (source && typeof source === 'object') {
        // List of {breakpoint: URL, ...}
        let element = null;

        if (type === 'svg') {
            const url = getSourceFromObject(source);

            if (url) {
                element = getResource(url, type);
            }
        } else {
            element = loadPicture(source);
        }

        if (element) {
            return element;
        } else {
            return Promise.reject(new Error('Plan. Invalid resource, breakpoint object doesn\'t have a matching breakpoint', source));
        }
    } else {
        return Promise.reject(new Error('Plan. Invalid resource, resource must be a URL, CSS selector or a breakpoint object with URL or CSS selectors.', source));
    }
}
