/* eslint-disable no-unused-vars */
import { animate } from 'motion';
import animationCreate from 'components/animations/animation-create';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';


// Default options for imageClipIn animation
const defaultOptions = {
    ease: easings.easeOut,
    duration: durations.title,
};

/**
 * Image clip/slide in element from right to left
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
function imageClipIn ($element, options, animationData) {
    // CSS properties which to animate
    let properties;

    if (animationData.direction < 0) {
        properties = {
            'clipPath': [
                'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)',
                'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
            ],
            'transform': [
                'scale(1.2)',
                'scale(1)',
            ],
        };
    } else {
        properties = {
            'clipPath': [
                'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
                'polygon(100% 0%, 0% 0%, 0% 100%, 100% 100%)',
            ],
            'transform': [
                'scale(1.2)',
                'scale(1)',
            ],
        };
    }

    return animate($element.get(0), properties, options);
}

export default animationCreate(imageClipIn, defaultOptions);
