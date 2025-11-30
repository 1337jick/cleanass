module.exports = {
    // Quality optimization
    optimization: {
        // When converting from PNG or JPG into WEBP
        webp: 80,

        // If we don't need to convert to webp set to false
        // webp: false,

        // When converting from PNG or JPG into AVIF
        // AVIF 55 quality slightly better than WEBP 80
        // WARNING: it takes 10x longer to convert to AVIF than to conver to WEBP with default effort "4"
        // but is slightly faster than WEBP with effort 2
        // avif: {
        //     quality: 55,
        //     effort: 2,
        // },

        // For older projects we can disable optimization and
        // files will be copied without optimizing by setting to false
        // png: false,
        // jpg: false,
    },

    // Change format and quality without resizing
    // For maintainable files we split all images into files by pages, eg.
    //   example.js, landing.js, contacts.js, etc.
    // convert: Object.assign({}, ...),

    // For maintainable files we split all images into files by pages, eg.
    //   example.js, landing.js, contacts.js, etc.
    // For older projects we can disable resizing by commenting following out
    resize: Object.assign({},
        require('./config-images-sizes/example.js'),
        require('./config-images-sizes/landing.js'),
        require('./config-images-sizes/blog.js'),
        require('./config-images-sizes/browser-message.js'),
        // require('./config-images-sizes/....js')
    ),
};
