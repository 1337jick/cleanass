const normalizeImageSizes = require('./normalize');

// Landing page specific image resizing configuration
module.exports = {
    '/media/landing/intro.jpg': normalizeImageSizes({
        '@xs':   { width: 360 },
        '@xl':   { width: 1652, quality: { webp: 99, avif: false, jpg: false, png: false } },
    }),
    
    '/media/landing/feature-*.jpg': normalizeImageSizes({
        '@xs':   { width: 360 },
        '@xl':   { width: 1000, quality: { webp: 99, avif: false, jpg: false, png: false } },
    }),
};