import $ from 'common/jquery';

/**
 * Returns translate of element
 *
 * @param {HTMLElement|Object} el element or jQuery element
 * @returns {Object} x and y corredinates of translate
 */
export function getTranslate(el) {
    const transform = $(el).css('transform');
    const translate = {
        x: 0,
        y: 0,
        scale: {
            x: 1,
            y: 1,
        },
    };

    if (transform) {
        const mat3d = transform.match(/^matrix3d\((.+)\)$/);
        if (mat3d) {
            const parts = mat3d[1].split(', ');
            translate.x = parts ? parseFloat(parts[12]) : 0;
            translate.y = parts ? parseFloat(parts[13]) : 0;
            translate.scale.x = parts ? parseFloat(parts[0]) : 1;
            translate.scale.x = parts ? parseFloat(parts[5]) : 1;
        } else {
            const mat = transform.match(/^matrix\((.+)\)$/);
            const parts = mat ? mat[1].split(', ') : null;
            translate.x = parts ? parseFloat(parts[4]) : 0;
            translate.y = parts ? parseFloat(parts[5]) : 0;
            translate.scale.x = parts ? parseFloat(parts[0]) : 1;
            translate.scale.x = parts ? parseFloat(parts[3]) : 1;
        }
    }

    return translate;
}
