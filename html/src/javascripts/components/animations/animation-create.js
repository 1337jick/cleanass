import $ from 'common/jquery';
import namespace from 'util/namespace';
import easings from 'components/animations/easings';
import durations from 'components/animations/durations';
import animateAll from 'components/animations/animate-all';

/**
 * THIS IS NOT A SEPARATE ANIMATION
 *
 * Wraps animation
 * When animation stats automatically cancels previous animation
 * Normalizes default options
 *
 * @param {function} animationCallback Animation function
 * @param {object} [defaultOptions={}] Default options
 * @returns {object} Animation controls
 */
export default function animationCreate(animationCallback, defaultOptions = {}) {
    const ns = namespace();

    return function (element, options, animationData) {
        const $element = $(element);

        // Stop previous animation
        const prevAnimation = $element.data(ns);

        if (prevAnimation) {
            prevAnimation.cancel();
            $element.data(ns, null);
        }

        // Reset visibility
        $element.removeClass('is-hidden is-invisible');

        // Convert options
        const opts = Object.assign({}, defaultOptions, options);
        opts.ease = easings.get(opts.ease);
        opts.duration = durations.get(opts.duration);
        opts.delay = durations.get(opts.delay);

        // Run animation
        let animation = animationCallback($element, opts, animationData);

        if (Array.isArray(animation)) {
            animation = animateAll(animation);
        }

        $element.data(ns, animation);

        // Add delay property, this is used by contentAnimation height plugin
        animation.delay = opts.delay;

        // When complete reset data
        animation.then(() => {
            if ($element.data(ns) === animation) {
                $element.data(ns, null);
            }
        });

        return animation;
    };
}
