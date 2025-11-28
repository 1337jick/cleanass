/**
 * Round number to sub-pixel based on DPR
 * This is needed to prevent blurry element
 *
 * @param {number} value Value
 * @returns {number} Rounded value
 */
export function roundByDPR (value) {
    const dpr = window.devicePixelRatio || 1;
    return Math.round(value * dpr) / dpr;
}
