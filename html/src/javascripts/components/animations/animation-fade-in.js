/* eslint-disable no-unused-vars */
import { animate } from 'motion';
import animationCreate from 'components/animations/animation-create';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';

// Default options for fade-in animation
const defaultOptions = {
    ease: easings.easeOut,
    duration: durations.slow,
};

/**
 * Fade in element from 0 to 1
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
function fadeIn($element, options, animationData) {
    // CSS properties which to animate
    const properties = {
        opacity: [0, 1],
    };

    return animate($element.get(0), properties, options);
}

export default animationCreate(fadeIn, defaultOptions);
