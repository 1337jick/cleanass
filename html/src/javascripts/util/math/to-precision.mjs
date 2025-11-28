/**
 * Round number to precision of number of digits
 *
 * @param {number} num Number which will be rounded
 * @param {number} digits Number of digits
 * @returns {number} Rounded number
 */
export default function toPrecision(num, digits) {
    if (num === ~~num) return num;
    const mult = Math.pow(10, digits);
    return ~~(num * mult) / mult;
}
