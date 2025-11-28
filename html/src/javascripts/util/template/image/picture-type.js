/**
 * Output image mime type
 * Implementation matches html/src/html/macros/image/image-picture-type.twig imagePictureType macro
 *
 * @param {string} type Type
 * @returns {string} Mime type
 */
export default function imagePictureType(type) {
    if (type === 'jpg') {
        return 'image/jpeg';
    } else if (type === 'svg') {
        return 'image/svg+xml';
    } else {
        return `image/${type}`;
    }
}
