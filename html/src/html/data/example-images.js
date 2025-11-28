module.exports = {
    /**
     * Generates and returns image data for testing.
     * To images is added a random string so that we can see in DevTools Network
     * that images are actually loaded correctly.
     *
     * @returns {object} Image data
     */
    generateExampleImage () {
        const nocache = '?_=' + Math.round(Math.random() * 999999);

        return {
            xs: {
                src: '/assets/images/media/example-images/stock-landscape@xs.webp' + nocache,
                width: 720,
                height: 1200
            },
            md: {
                src: '/assets/images/media/example-images/stock-landscape@md.webp' + nocache,
                width: 1080,
                height: 675
            },
            xxl: {
                src: '/assets/images/media/example-images/stock-landscape@xxl.webp' + nocache,
                width: 1920,
                height: 1200
            },
            xxxl: {
                src: '/assets/images/media/example-images/stock-landscape@xxxl.webp' + nocache,
                width: 2400,
                height: 1500
            }
        };
    }
};
