import responsive from 'util/responsive';

/**
 * Emulate CSS scaled()
 *
 * @param {number} value Value
 * @returns {number} Scaled value
 */
export default function cssScale(value) {
    if (responsive.matches('md-up')) {
        return value * Math.min(1, window.innerWidth / 1200);
    } else {
        return value;
    }
}
