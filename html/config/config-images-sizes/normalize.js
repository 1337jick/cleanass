// Image ratios
//
// Image ratios are values by how much we must multiply 1440 design image to get images for
// other breakpoints.
//
// Ratios are calculated by measuring 4 column width on 1440, 1920 and 2440
// and then dividing those values to get ratios (exception is `xs` because on mobile grid
// column count is different; and also on mobile images already are 2x size)
//
// We are measuring grid instead of using viewport ratios (as on `xs`) because on actual websites
// images are inside the container and grid (which has paddings, gutter, margins, max-width) and
// would result in images smaller than needed
const IMAGE_RATIOS = {
    // 0.25 (exception, we use viewport ratio here)
    '@xs': 360 / 1440,

    // `md` same as in 1440 design (it used to be 0.75, but that was too small)
    '@md': 1,

    // ~ 1920 / 1440 (target viewport size is 1920, design viewport size is 1440)
    '@xxl': 1.4,

    // ~ 2440 / 1440 (target viewport size is 2440, design viewport size is 1440)
    // + 0.8 adjustment for images inside the container-h/grid
    // (calculated by measuring 6 column width on 1440, 2399, 2440)
    '@xxxl': 1.78,
};

/**
 * Multiply all size properties with some value
 *
 * @param {object} src Source
 * @param {number} mult Number which to mulitplty with
 * @returns {object} Source
 */
function multiply (src, mult) {
    const output = Object.assign({}, src);

    if (src.width) {
        output.width = Math.round(src.width * mult);
    }
    if (src.minWidth) {
        output.minWidth = Math.round(src.minWidth * mult);
    }
    if (src.maxWidth) {
        output.maxWidth = Math.round(src.maxWidth * mult);
    }
    if (src.height) {
        output.height = Math.round(src.height * mult);
    }
    if (src.minHeight) {
        output.minHeight = Math.round(src.minHeight * mult);
    }
    if (src.maxHeight) {
        output.maxHeight = Math.round(src.maxHeight * mult);
    }
    if (src.multiplier) {
        output.multiplier = src.multiplier * mult;
    }

    return output;
}

/**
 * Generate different image sizes from '@xl' or 'design'
 *
 * @param {object} sizes Size information
 * @param {object} [options] Options
 * @param {boolean} [options.zoomed] Multiply image size by 1.1 to allow zoom animation on website
 * @returns
 */
module.exports = function normalizeImageSizes (sizes, options = { zoomed: false }) {
    const zoom = options.zoomed ? (typeof options.zoomed === 'number' ? options.zoomed : 1.1) : 1;

    // Go through all sizes
    for (let size in sizes) {
        // Find which media is being used in the name, eg. @xs, @xl, @xxxl
        const sizeMedia = size.replace(/^[^@]+/, '');

        // Find design size which ends with: "@xl", "design" or "-design"
        // we allow to have some prefix "prefix@xl", "prefix-design"
        let design = null;
        let namePrefix = '';

        if (size === 'design') {
            design = sizes[size];
            namePrefix = '';
        } else if (size.slice(-3) === '@xl') {
            design = sizes[size];
            namePrefix = size.slice(0, -3);
        } else if (size.slice(-7) === '-design') {
            design = sizes[size];
            namePrefix = size.slice(0, -7);
        }

        // For sizes which are not in IMAGE_RATIOS and is not "design" / "@xl" size
        // multiplty them by "zoom"
        if (!design && !(sizeMedia in IMAGE_RATIOS)) {
            sizes[size] = multiply(sizes[size], zoom);
        }

        // Generate sizes which are in IMAGE_RATIOS from "design" / "@xl" size
        if (design) {
            for (let size in IMAGE_RATIOS) {
                const newSizeName = namePrefix + size;

                if (!(newSizeName in sizes)) {
                    sizes[newSizeName] = multiply(design, IMAGE_RATIOS[size] * zoom);
                }
            }
        }
    }

    // Delete design sizes, we don't need to output them, they are only
    // used to generate other sizes
    // Also deletes falsy sizes
    for (let size in sizes) {
        if (size === 'design' || size.slice(-3) === '@xl' || size.slice(-7) === '-design' || !sizes[size]) {
            delete(sizes[size]);
        }
    }

    // Resize mobile images 2x
    // Mobile images are images which ends with "@xs"
    for (let size in sizes) {
        const isMobileSize = size.match(/@xs$/);

        if (isMobileSize) {
            sizes[size] = multiply(sizes[size], 2);
        }
    }

    return sizes;
};
