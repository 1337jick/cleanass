/**
 * Keep browser message images as PNG
 * because IE11 doesn't support webp
 */
module.exports = {
    '/media/browser-message/*.png': {
        // Optimize and keep .png images
        // Without this png images will be converted to webp and removed
        // Width is needed, otherwise it's ignored, this is a bug
        '': { width: 3000, quality: { png: 90 } },
    },
};
