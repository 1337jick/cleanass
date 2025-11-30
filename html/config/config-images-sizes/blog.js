const normalizeImageSizes = require('./normalize');

// Landing page specific image resizing configuration
module.exports = {
    '/media/blog/ghostpoop.webp': normalizeImageSizes({
        '@xs':   { width: 360 },
        '@xl':   { width: 1400, quality: { webp: 99, avif: false, jpg: false, png: false } },
    }),
    '/media/blog/anxiety_dog.webp': normalizeImageSizes({
        '@xs':   { width: 360 },
        '@xl':   { width: 1400, quality: { webp: 99, avif: false, jpg: false, png: false } },
    }),
    '/media/blog/asleepontoilet.webp': normalizeImageSizes({
        '@xs':   { width: 360 },
        '@xl':   { width: 1400, quality: { webp: 99, avif: false, jpg: false, png: false } },
    }),
    
};