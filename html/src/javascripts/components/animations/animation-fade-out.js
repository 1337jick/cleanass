/* eslint-disable no-unused-vars */
import { animate } from 'motion';
import animationCreate from 'components/animations/animation-create';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';

// Default options for fade-out animation
const defaultOptions = {
    ease: easings.easeIn,
    duration: durations.slow,
};

/**
 * Fade out element from current opacity to 0
 *
 * @param {object} $element Element
 * @param {object} options Options
 * @param {function} options.ease Easing function
 * @param {number} options.duration Duration in seconds
 * @param {object} animationData Animation data
 * @param {number} animationData.count Total number of items
 * @param {object} animationData.current Item on which animation is running on
 * @param {object} animationData.next Item which will be shown
 * @param {object} animationData.prev Item which will be hidden
 * @param {number} animationData.direction Animation direction, either 1 (next) or -1 (previous)
 * @returns {object} Animation
 */
function fadeOut($element, options, animationData) {
    // CSS properties which to animate
    const properties = {
        opacity: [null, 0],
    };

    return animate($element.get(0), properties, options);
}

export default animationCreate(fadeOut, defaultOptions);
