const POSITIONS = {
    '0%': 'Min',
    '50%': 'Mid',
    '100%': 'Max',
};

/**
 * Converts object-fit and object-position values into SVG preserveAspectRatio attribute value
 *
 * @param {*} $element
 */
export function objectFitToSvg (styles) {
    const objectFit = styles['object-fit'];
    const objectPosition = styles['object-position'].split(' ');
    const svgAlignX = POSITIONS[objectPosition[0]] || POSITIONS['50%'];
    const svgAlignY = POSITIONS[objectPosition[1] || objectPosition[0]] || POSITIONS['50%'];
    const svgScale = objectFit === 'cover' ? 'slice' : 'meet';

    return `x${ svgAlignX }Y${ svgAlignY } ${ svgScale }`;
}
