/**
 * Animation easing functions
 * Used by parallax and contentAnimation plugins
 *
 * @license BSD License
 * @see {@link https://github.com/bameyrick/js-easing-functions/blob/master/src/index.ts}
 * @author Ben Meyrick <https://github.com/bameyrick/js-easing-functions>
 * @author Robert Penner <http://robertpenner.com/easing/>
 * @author George McGinley Smith <http://gsgd.co.uk/sandbox/jquery/easing/>
 * @version 1.0.3
 */

export function easeInExpo(x, t, b, c, d) {
    return t === 0 ? b : c * Math.pow(2, 10 * (t / d - 1)) + b;
}
export function easeOutExpo(x, t, b, c, d) {
    return t === d ? b + c : c * (-Math.pow(2, (-10 * t) / d) + 1) + b;
}
export function easeInOutExpo(x, t, b, c, d) {
    if (t === 0) return b;
    if (t === d) return b + c;
    if ((t /= d / 2) < 1) return (c / 2) * Math.pow(2, 10 * (t - 1)) + b;
    return (c / 2) * (-Math.pow(2, -10 * --t) + 2) + b;
}

export function easeInQuad(x, t, b, c, d) {
    return c * (t /= d) * t + b;
}
export function easeOutQuad(x, t, b, c, d) {
    return -c * (t /= d) * (t - 2) + b;
}
export function easeInOutQuad(x, t, b, c, d) {
    if ((t /= d / 2) < 1) {
        return (c / 2) * t * t + b;
    }
    return (-c / 2) * (--t * (t - 2) - 1) + b;
}

export function easeInCubic(x, t, b, c, d) {
    return c * (t /= d) * t * t + b;
}
export function easeOutCubic(x, t, b, c, d) {
    return c * ((t = t / d - 1) * t * t + 1) + b;
}
export function easeInOutCubic(x, t, b, c, d) {
    if ((t /= d / 2) < 1) {
        return (c / 2) * t * t * t + b;
    }
    return (c / 2) * ((t -= 2) * t * t + 2) + b;
}

// export function easeInQuart(x, t, b, c, d) {
//     return c * (t /= d) * t * t * t + b;
// }
// export function easeOutQuart(x, t, b, c, d) {
//     return -c * ((t = t / d - 1) * t * t * t - 1) + b;
// }
// export function easeInOutQuart(x, t, b, c, d) {
//     if ((t /= d / 2) < 1) {
//         return (c / 2) * t * t * t * t + b;
//     }
//     return (-c / 2) * ((t -= 2) * t * t * t - 2) + b;
// }

// export function easeInQuint(x, t, b, c, d) {
//     return c * (t /= d) * t * t * t * t + b;
// }
// export function easeOutQuint(x, t, b, c, d) {
//     return c * ((t = t / d - 1) * t * t * t * t + 1) + b;
// }
// export function easeInOutQuint(x, t, b, c, d) {
//     if ((t /= d / 2) < 1) {
//         return (c / 2) * t * t * t * t * t + b;
//     }
//     return (c / 2) * ((t -= 2) * t * t * t * t + 2) + b;
// }

// export function easeInSine(x, t, b, c, d) {
//     return -c * Math.cos((t / d) * (Math.PI / 2)) + c + b;
// }
// export function easeOutSine(x, t, b, c, d) {
//     return c * Math.sin((t / d) * (Math.PI / 2)) + b;
// }
// export function easeInOutSine(x, t, b, c, d) {
//     return (-c / 2) * (Math.cos((Math.PI * t) / d) - 1) + b;
// }

// export function easeInCirc(x, t, b, c, d) {
//     return -c * (Math.sqrt(1 - (t /= d) * t) - 1) + b;
// }
// export function easeOutCirc(x, t, b, c, d) {
//     return c * Math.sqrt(1 - (t = t / d - 1) * t) + b;
// }
// export function easeInOutCirc(x, t, b, c, d) {
//     if ((t /= d / 2) < 1) {
//         return (-c / 2) * (Math.sqrt(1 - t * t) - 1) + b;
//     }
//     return (c / 2) * (Math.sqrt(1 - (t -= 2) * t) + 1) + b;
// }

/**
 * easeSectionInverse is used to move element so that it looks like it's changing from being normal
 * scroll to sticky smoothly.
 * Amount of translateY() applied to element needs to be half of the scroll distance
 */
export function easeSectionInverse (x, time, start, diff, duration) {
    const t = time / duration;
    return (t * t) * diff + start;
}

/**
 * easeSection is used to move element so that it looks like it's changing from being sticky
 * to normal scroll smoothly.
 * Amount of translateY() applied to element needs to be half of the scroll distance
 */
export function easeSection (x, time, start, diff, duration) {
    const t = time / duration;
    return (2 * t - t * t) * diff + start;
}
