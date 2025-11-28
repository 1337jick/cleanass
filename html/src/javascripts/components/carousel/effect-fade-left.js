import getOverflowDistance from './get-overflow-distance';

// Distance in % (from 0 to 1) how much item must move to be fully invisible
const HIDE_DISTANCE = 0.5;

/**
 * Effect to fade out content which goes to the left
 */
export default {
    /**
     * Update carousel item
     *
     * @param {object} details Carousel details
     * @param {number} index Item index
     * @param {JQuery} $element Item element
     */
    update(details, index, $element) {
        const distance = getOverflowDistance(details, index);
        const opacity = distance < 0 ? Math.max(0, 1 - Math.abs(distance) / HIDE_DISTANCE) : 1;

        $element.css({
            opacity: opacity,
        });
    },
};
