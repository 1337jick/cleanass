/*
 * Run CSS transitions on elements
 */

import $ from 'common/jquery';
import 'util/animation/jquery.transitionend';
import map from 'lodash/map';
import flatten from 'lodash/flatten';
import filter from 'lodash/filter';
import namespace from 'util/namespace';

const OUT_ANIMATION_SUFFIXES = ['-out', '-disappear'];
const REGEX_IS_OUT_ANIMATION = new RegExp(`(${OUT_ANIMATION_SUFFIXES.join('|')})`);

let stopSchedule = null;

function each(arr, fn) {
    for (let i = 0, ii = arr.length; i < ii; i++) fn(arr[i]);
}

function transitionCall(callbacks, $element, index, callback) {
    const callbacksCloned = [].concat(callbacks);

    while (callbacksCloned && callbacksCloned.length) {
        let fn = callbacksCloned.shift();
        let response = fn($element, index);

        if (response && response.then) {
            response.then(transitionCall.bind(this, callbacksCloned, $element, index, callback));

            // Encountered a promise, stop futher execution until promise is resolved
            return;
        }
    }

    callback();
}

function transition(options, element, index) {
    const $element = $(element);
    const ns = namespace();
    let stopped = false;
    let beforeWasCalled = false;
    let transitionWasCalled = false;
    let promiseResolve = null;

    if (options.duration === 0 && options.delay === 0) {
        stopped = true;
        transitionCall(options.before, $element, index, () => {});
        transitionCall(options.transition, $element, index, () => {});
        transitionCall(options.after, $element, index, () => {});

        if (promiseResolve) {
            promiseResolve();
        }
    } else {
        // Stop event was triggered before we called transition
        $element.on(`transitionstop.${ns}`, (e) => {
            if ($element.is(e.target) && !stopped) {
                stopped = true;

                $element.off(`.${ns}`);

                // We ignore promises since we need to stop event immediatelly
                if (!beforeWasCalled) {
                    transitionCall(options.before, $element, index, () => {});
                }
                if (!transitionWasCalled) {
                    transitionCall(options.transition, $element, index, () => {});
                }
                transitionCall(options.after, $element, index, () => {});

                if (options.duration) {
                    $element.css('transition-duration', '').css('--transition-duration', '');
                }

                if (promiseResolve) {
                    promiseResolve();
                }
            }
        });

        return new Promise((resolve) => {
            promiseResolve = resolve;

            if (!stopped) {
                beforeWasCalled = true;
                transitionCall(options.before, $element, index, () => {
                    if (options.transition.length) {
                        if (options.duration) {
                            $element.css('transition-duration', `${options.duration}ms`).css('--transition-duration', `${options.duration}ms`);
                        }

                        requestAnimationFrame(() => {
                            // Delay before transition, there always should be at least some
                            // delay for CSS animations to be animated properly
                            setTimeout(() => {
                                if (!stopped) {
                                    transitionWasCalled = true;
                                    transitionCall(options.transition, $element, index, () => {
                                        // Wait till transition ends
                                        $element.transitionend().then(() => {
                                            $element.off(`.${ns}`);
                                            transitionCall(options.after, $element, index, () => {
                                                if (options.duration) {
                                                    $element.css('transition-duration', '').css('--transition-duration', '');
                                                }

                                                resolve();
                                            });
                                        });
                                    });
                                }
                            }, options.delay);
                        });
                    } else {
                        resolve();
                    }
                });
            } else {
                resolve();
            }
        });
    }
}

/**
 * Convert list of animation names into an animation object
 *
 * @param {array} args Arguments
 */
function transitionArgsToOptions(args) {
    const options = {
        before: [],
        transition: [],
        after: [],
        delay: 16,
        duration: null,
    };

    // Marge all transitions into single options arrays
    for (let i = 0, ii = args.length; i < ii; i++) {
        let obj = args[i];

        if (typeof obj === 'string') {
            // String may be a space separated list of animation names
            const objList = obj.split(' ');
            let objArr = [];

            for (let k = 0; k < objList.length; k++) {
                const name = objList[k];

                // generate a sequence if it doesn't exist
                if (!(name in $.transition.sequences)) {
                    $.transition.sequences[name] = $.transition.generateSequenceAuto(name);
                }

                // string -> object
                objArr = objArr.concat($.transition.sequences[name]);
            }

            obj = objArr;
        }

        if ($.isPlainObject(obj)) {
            // obj -> array
            obj = [obj];
        }

        if (Array.isArray(obj)) {
            for (let i = 0; i < obj.length; i++) {
                if ($.isPlainObject(obj[i])) {
                    if (obj[i].before) options.before.push(obj[i].before);
                    if (obj[i].transition) options.transition.push(obj[i].transition);
                    if (obj[i].after) options.after.push(obj[i].after);
                    if (obj[i].delay) options.delay = Math.max(options.delay, obj[i].delay);
                    if (obj[i].duration) options.duration = obj[i].duration;
                }
            }
        }
    }

    return options;
}

$.fn.transition = function () {
    // Arguments are options or sequence names
    const args = [...arguments];
    const options = transitionArgsToOptions(args);

    // Last argument can be a callback function
    const lastarg = args[args.length - 1];
    const callback = typeof lastarg === 'function' ? lastarg : null;

    // Call callback when transitions for all elements complete
    const promises = this.toArray().map(transition.bind(this, options));

    if (callback) {
        Promise.all(promises).then(callback);
    }

    return this;
};

/*
 * Stop transition and trigger callback when done
 */

$.fn.transitionstop = function (callback) {
    const $element = $(this);

    // By triggering 'transitionend' event all current animations will
    // enter 'after' phase
    this.trigger('transitionend');
    this.trigger('transitionstop');

    if (typeof callback === 'function') {
        if (stopSchedule) {
            stopSchedule.push(callback.bind(this, $element));
        } else {
            stopSchedule = [callback.bind(this, $element)];

            // We batch callbacks because if there is more than 1 then
            // they will be out of sync
            new Promise(() => {
                let schedule = stopSchedule;
                stopSchedule = null;

                // Small delay to make sure animations are complete and
                // in case transitionend callbacks use promises those promises
                // are actually called before we trigger transitionstop callbacks
                requestAnimationFrame(function () {
                    each(schedule, (fn) => fn($element));
                });
            });
        }
    }

    return this;
};

/*
 * Predefined animation sequences
 */

$.transition = {
    sequences: {
        // Show element before starting animation
        show: {
            before: ($el) => $el.removeClass('is-hidden is-invisible is-invisible--js is-invisible--md-up-js'),
        },

        // Hide element after animation completes
        hide: {
            after: ($el) => $el.addClass('is-hidden'),
        },

        // Hide element after animation completes
        hideInvisible: {
            after: ($el) => $el.removeClass('is-hidden').addClass('is-invisible'),
        },
    },
};

/*
 * Predefined animation sequence generation utility functions
 */

/**
 * Generate animation sequence
 *
 * @param  {...any} animations Each animation is either sequence name or an animation object
 * @returns {array} Animation sequence object
 */
$.transition.generateSequence = function (...animations) {
    return flatten(
        map(animations, (name) => {
            if (typeof name === 'string') {
                if (name in $.transition.sequences) {
                    return $.transition.sequences[name];
                } else {
                    return {
                        before: ($el) => $el.addClass(`animation animation--${name} animation--${name}--inactive disable-transitions`),
                        transition: ($el) => $el.removeClass(`animation--${name}--inactive disable-transitions`).addClass(`animation--${name}--active`),
                        after: ($el) => $el.removeClass(`animation animation--${name} animation--${name}--active`),
                    };
                }
            } else {
                return name;
            }
        }),
    );
};

/**
 * Generate animation sequence for "in" animation, showing an element
 *
 * @param  {...any} animations Each animation is either existing sequence name, a name or an animation object
 * @returns {array} Animation sequence object
 */
$.transition.generateSequenceIn = function (...animations) {
    if (animations.length) {
        return $.transition.generateSequence.apply(null, [].concat(animations, 'show'));
    } else {
        return [];
    }
};

/**
 * Generate animation sequence for "out" animation, hiding an element after animation completes
 *
 * @param  {...any} animations Each animation is either existing sequence name, a name or an animation object
 * @returns {array} Animation sequence object
 */
$.transition.generateSequenceOut = function (...animations) {
    if (animations.length) {
        return $.transition.generateSequence.apply(null, [].concat(animations, 'hide'));
    } else {
        return [];
    }
};

/**
 * Automatically generate either "in" or "out" animation based on animation name
 *
 * @param  {...any} animations Each animation is either existing sequence name, a name or an animation object
 * @returns {array} Animation sequence object
 */
$.transition.generateSequenceAuto = function (...animations) {
    const animationsIn = filter(animations, (name) => typeof name === 'string' && !REGEX_IS_OUT_ANIMATION.test(name));
    const animationsOut = filter(animations, (name) => typeof name === 'string' && REGEX_IS_OUT_ANIMATION.test(name));
    const animationsRaw = filter(animations, (name) => typeof name !== 'string');

    return [].concat($.transition.generateSequenceIn(...animationsIn), $.transition.generateSequenceOut(...animationsOut), animationsRaw);
};
