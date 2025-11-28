import durations from 'components/animations/durations';
import lineOut from 'components/animations/animation-line-out';

/**
 * Text animation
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
export default function textOut (element, options) {
    options = Object.assign({
        duration: durations.text,
        stagger: durations.textStagger,
    }, options);

    return lineOut(element, options);
}
