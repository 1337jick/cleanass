/* eslint-disable no-unused-vars */
import { animate } from 'motion';
import animationCreate from 'components/animations/animation-create';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';

// Default options for height animation
const defaultOptions = {
    height: 0,
    ease: easings.easeInOut,
    duration: durations.slow,
};

/**
 * Animate height of the element from current height
 * to options.height
 *
 * @param {object} $element Element
 * @param {object} options Options
 * @param {number} options.height Height to which to animate to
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
function height($element, options, animationData) {
    // CSS properties which to animate
    const properties = {
        height: [`${$element.outerHeight()}px`, `${options.height}px`],
    };

    const opts = Object.assign({}, options);
    delete(opts.height);

    return animate($element.get(0), properties, opts);
}

export default animationCreate(height, defaultOptions);
