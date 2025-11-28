import cssScale from 'components/carousel/css-scale';

/**
 * Horizontal carousel where carousel only takes part of the screen and
 * we need to move items so that they are always visible on the left / right sides
 *
 * @param {object} details Carousel details
 * @param {number} index Item index
 * @param {JQuery} $element Item element
 */
export default {
    /**
     * Update carousel item
     *
     * @param {object} details Carousel details
     * @param {number} idx Item index
     * @param {JQuery} $element Item element
     */
    update(details, index, $element) {
        const trackProgress = details.progressTrack;
        const count = details.size;
        const spacing = cssScale(details.spacing);
        const slideWidth = $element.width() + parseInt($element.css('padding-left'), 10) + parseInt($element.css('padding-right'), 10);

        // Calculate item offset relative to the centered item (index)
        // First item by default is 0, but if it's moved left, then it becomes -1
        // Fourth item by default is 3, but it's moved left, then it becomes 2
        let itemOffset = index - trackProgress * count;

        if (itemOffset < -1.61) {
            // If item is out of viewport on left side, then move it to right side
            itemOffset = itemOffset + count;
        } else if (count > 1 && itemOffset > count - 1.61) {
            // If item is out of viewport on right side, then move it to left side
            itemOffset = itemOffset - count;
        }

        // Current element offset in the list, items are not `position: absolute`
        const currentX = index * slideWidth;
        const x = itemOffset * (slideWidth + spacing);

        $element.css({
            transform: `translate3d(${x - currentX}px, 0px, 0px)`,
        });
    },
};
