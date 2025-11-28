const normalizeImageSizes = require('./normalize');

// Instructions how to resize images
// Resize configuration format is a FILE_GLOB: CONFIGURATION where FILE_GLOB is a string used
// to match paths and CONFIGURATION is an object where each key is resized image filename postfix
// and each value is instruction how to resize source image
module.exports = {
    /*
    '/media/test/*.*': {
        // filename postfix: { size }

        // resize to specific size, all parts of image which overflow will be cropped
        '@xs': { width: 100, height: 100 },

        // resize to specific size, when croping uses 'position' as a center point
        // around which to crop the image:
        //   [0.5, 0.5] == center (default),
        //   [0, 0] == left top corner,
        //   [1, 1] == right bottom corner
        '@md': { width: 100, height: 100, position: [0.5, 0.5] },

        // Set specific quality for all image formats
        // '@md': { width: 100, height: 100, position: [0.5, 0.5], quality: 80 },

        // Set different quality for different image formats
        // '@md': { width: 100, height: 100, position: [0.5, 0.5], quality: { webp: 80, jpg: 90, png: 90 } },

        // resize to specific width; height will be automatically choosen to preserve
        // image aspect ratio
        '@lg': { width: 300 },

        // resize to specific height; width will be automatically choosen to preserve
        // image aspect ratio
        '@xl': { height: 500 },

        // multiply image width and height with a value
        '@xxl': { multiplier: 0.5 },

        // resize to at given width or height so that other dimension is larger than constraint; aspect ratio is preserved
        '@xxl': { minWidth: 800, minHeight: 800 },

        // resize to at given width or height so that other dimension is small than constraint; aspect ratio is preserved
        '@xxl-small': { maxWidth: 800, maxHeight: 800 },
    },
    */

    // To avoid repeating same instructions each time we have defined normalizeImageSizes function
    // which generates different sizes from "@xl", for @xs we usually have different aspect ratio than on desktop
    //
    '/media/example-images/stock-*.*': normalizeImageSizes({
        // '@xs' is optional, it will be resized from 1440 to 360 by default
        // this is here only for example to show to overwrite it
        '@xs':   { width: 360 },

        // normalizeImageSizes will generate from '@xs', '@md', '@xxl', '@xxxl' sizes from '@xl'
        '@xl':   { width: 1440 },

        // Smaller image with a "-small" prefix
        // normalizeImageSizes will generate from '-small@xs', '-small@md', '-small@xxl', '-small@xxxl' sizes from '-small@xl'
        '-small@xs': { width: 240 },
        '-small@xl': { width: 720 },

        // "@xl" is the same as "design" / "-design"
        '-medium@xs': { width: 280 },
        '-medium-design': { width: 920 },
    }),

    '/media/example-images/alt-portrait.*': normalizeImageSizes({
        // '@xs' is optional, it will be resized from 1440 to 360 by default
        // this is here only for example to show to overwrite it
        // For this test we don't generated '@xs' image, we have actual separate 'alt-portrait@xs.jpg' image
        '@xs':   false,
        '@xl':   { width: 1440 },
    }),
};
