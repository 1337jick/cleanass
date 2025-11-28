/**
 * Linear interpolation from start to end using the given amount
 *
 * @param {number} start Start
 * @param {number} end End
 * @param {number} amount Amount
 * @returns {number} Interpolated value
 */
export default function lerp(start, end, amount) {
    return (1 - amount) * start + amount * end;
}
