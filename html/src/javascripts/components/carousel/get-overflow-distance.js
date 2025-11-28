/**
 * Returns items current distance from the center
 * If element is on the left side of the center then number < 0
 * If element is on the right side of the center then number > 0
 * If element is in the center, then 0
 *
 * @param {object} details Details
 * @param {number} index Item index
 * @returns {number} Distance
 */
export default function getOverflowDistance(details, index) {
    const distance = details.positions[index].distance * details.slidesPerView;
    const edge = details.slidesPerView - 1;

    if (distance >= 0 && distance < edge) {
        return 0;
    } else if (distance >= edge) {
        return distance - edge;
    } else {
        return distance;
    }
}
