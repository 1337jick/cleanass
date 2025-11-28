import $ from 'common/jquery';
import { animate } from 'motion';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';
import animateAll from 'components/animations/animate-all';
import animationCreate from 'components/animations/animation-create';
import 'util/jquery/split-text';

// Default options for title animation
const defaultOptions = {
    ease: easings.easeOut,
    duration: durations.text,
    stagger: durations.textStagger,
    delay: 0,
};

/**
 * Character animation
 * Usually used by "title", but not used directly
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
function char(element, options) {
    const $element = $(element);

    if ($element.data('split-lines')) $element.splitLines('destroy');
    $element.removeClass('is-hidden').splitChars();

    const $chars = $element.find('.char');
    const props = {
        transform: ['translateY(calc(100% + var(--word-margin)))', 'translateY(0%)'],
        opacity: [0, 1],
    };

    const delay = options.delay || 0;
    const stagger = options.stagger || 0;
    const animations = [];

    for (let i = 0; i < $chars.length; i++) {
        const charIndex = $chars.eq(i).data('char-index');
        const charDelay = parseInt(charIndex) * stagger + delay;
        const opts = Object.assign({}, options, { delay: charDelay || 0 });

        delete(opts.stagger);

        animations.push(animate($chars[i], props, opts));
    }

    return animateAll(animations);
}

export default animationCreate(char, defaultOptions);
