import $ from 'common/jquery';
import namespace from 'util/namespace';

const REGEX_DURATION = /(-?[\d.]+)(ms|s)/g;

function getDuration(duration) {
    let maxDuration = 0;

    if (duration) {
        String(duration).replace(REGEX_DURATION, (_, durationStr, unit) => {
            let durationValue = parseFloat(durationStr) || 0;

            if (unit === 's') {
                durationValue *= 1000;
            }

            maxDuration = Math.max(maxDuration, durationValue);
        });
    }

    return maxDuration;
}

$.fn.transitionduration = function (default_duration) {
    let transition = getDuration($(this).css('transition-duration'));
    if (transition) transition += getDuration($(this).css('transition-delay'));

    let animation = getDuration($(this).css('animation-duration'));
    if (animation) animation += getDuration($(this).css('animation-delay'));

    return Math.max(transition, animation, default_duration || 0, 0);
};

/**
 * Returns promise, which is resolved when all elements have finishsed
 * their transitions and animations
 */
$.fn.transitionend = function () {
    return Promise.all(
        this.toArray().map(function (element) {
            return new Promise((resolve) => {
                const $element = $(element);
                const ns = namespace();
                const event = `transitionstop.${ns}`;
                const duration = $element.transitionduration();

                const timer = setTimeout(() => {
                    $element.off(event);
                    resolve();
                }, duration + 16 /* 1 frame */);

                $element.on(event, function (e) {
                    if ($element.is(e.target)) {
                        clearTimeout(timer);
                        $element.off(event);
                        resolve();
                    }
                });
            });
        }),
    );
};

/**
 * Returns promise, which is resolved when all elements and their children have
 * finishsed their animations
 */
$.fn.animationend = function () {
    const promises = this.toArray().map((element) => {
        return new Promise((resolve) => {
            const $element = $(element);
            const ns = namespace();
            const eventStart = 'webkitAnimationStart.' + ns + ' ' + 'animationstart.' + ns;
            const eventEnd = 'webkitAnimationEnd.' + ns + ' ' + 'animationend.' + ns;

            let pending = 0;

            $element.on(eventStart, (e) => {
                const $target = $(e.target);

                // Infinite animations won't stop, we are not interested in them
                if ($target.css('animationIterationCount') !== 'infinite') {
                    pending++;
                }
            });

            $element.on(eventEnd, function () {
                pending--;

                if (pending <= 0) {
                    $element.off(eventStart).off(eventEnd);
                    resolve();
                }
            });
        });
    });

    return Promise.all(promises);
};
