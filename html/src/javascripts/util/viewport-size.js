import detect from 'util/detect';
import uiEventQueue from 'util/parallax/queue';
/*
 * Prevent keyboard appearing / disappearing from changing svh, lvh values; but only if
 * browsers doesn't support natively lvh, svg, dvh units
 * We save last known largest svh/lvh values and return them instead of actual values
 * until phone orientation changes
 */

let polyfillElement = null;

// On iOS svh/lvh are supported and doesn't change when keyboard is shown/hidden
// When using polyfill (iOS < 16.3) we need to detect when keyboard is shown / hidden
// and prevent value change.
const POLYFILL_VH_UNITS = !CSS.supports || !CSS.supports('top', '1lvh');
const POLYFILL_LOCK_KEYBOARD_RESIZE = POLYFILL_VH_UNITS && detect.isMobile();

let svhValue = 0;
let lvhValue = 0;

let lvhValueCache = 0;
let lvhValueIsDirty = true;

let svhValueCache = document.documentElement.clientHeight / 100;

// Calculate SVH value on each frame and cache it to prevent forced reflows
uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, () => {
    svhValueCache = document.documentElement.clientHeight / 100;
});

function getPolyfillElement() {
    if (!polyfillElement) {
        polyfillElement = document.createElement('div');
        polyfillElement.style.width = '1px';
        polyfillElement.style.height = '100vh';
        polyfillElement.style.position = 'fixed';
        polyfillElement.style.left = '0';
        polyfillElement.style.top = '0';
        polyfillElement.style.bottom = '0';
        polyfillElement.style.visibility = 'hidden';
        polyfillElement.style.contain = 'strict';
        document.body.appendChild(polyfillElement);

        // Observe resize of the element and only then re-calculate LVH
        // Used to prevent unnecessary Forced reflows
        const lvhResizeObserver = new ResizeObserver(function () {
            lvhValueIsDirty = true;
        });

        // When queue is reset force recalculate lvh value
        uiEventQueue.add(uiEventQueue.QUEUE_RESET, () => {
            lvhValueIsDirty = true;
        }, true);

        lvhResizeObserver.observe(polyfillElement);
    }
    return polyfillElement;
}

function getSVH() {
    return svhValueCache;
}
function getLVH() {
    if (lvhValueIsDirty) {
        lvhValueCache = getPolyfillElement().clientHeight / 100;
        lvhValueIsDirty = false;
    }
    return lvhValueCache;
}

/**
 * Returns 1svh value in pixels
 *
 * @returns {number} Value of 1svh in pixels
 */
export function svh() {
    const svh = getSVH();

    if (POLYFILL_LOCK_KEYBOARD_RESIZE && isDynamic()) {
        checkOrientationChange();
        svhValue = Math.max(svhValue, svh);
        return svhValue;
    } else {
        return svh;
    }
}

/**
 * Returns 1lvh value in pixels
 *
 * @returns {number} Value of 1lvh in pixels
 */
export function lvh() {
    const lvh = Math.max(svhValue, getLVH());

    if (POLYFILL_LOCK_KEYBOARD_RESIZE && isDynamic()) {
        checkOrientationChange();
        lvhValue = Math.max(lvhValue, lvh);
        return lvhValue;
    } else {
        return lvh;
    }
}

/**
 * Returns 1dvh value in pixels
 *
 * @returns {number} Value of 1dvh in pixels
 */
export function dvh() {
    const dvh = window.innerHeight / 100;
    return Math.max(svh(), Math.min(lvh(), dvh));
}

/**
 * Returns whether svh, lvh and dvh values are different from each other
 *
 * @returns {boolean} True if units are different, otherwise false
 */
export function isDynamic() {
    return getSVH() !== getLVH();
}

/*
 * If there is no native support for lvh, svh, dvh units we need to reset
 * values on orientation change
 * ----------------------------------------------------------------------------
 */

const ORIENTATION_PORTRAIT = 0;
const ORIENTATION_LANDSCAPE = 1;

let orientationMedia = null;
let orientation = getOrientation();

/**
 * Returns current orientation
 * Used only if there is no native support for lvh, svh, dvh units!
 *
 * @returns {number} Orientation
 */
function getOrientation() {
    // Cache media
    if (!orientationMedia) {
        orientationMedia = matchMedia('(max-aspect-ratio: 13/9)');
    }
    return orientationMedia.matches ? ORIENTATION_PORTRAIT : ORIENTATION_LANDSCAPE;
}

/**
 * On orientation change reset cached svh/lvh values
 * Used only if there is no native support for lvh, svh, dvh units!
 */
function checkOrientationChange() {
    const newOrientation = getOrientation();
    if (newOrientation !== orientation) {
        orientation = newOrientation;
        svhValue = 0;
        lvhValue = 0;
    }
}

export default {
    svh,
    lvh,
    dvh,
    isDynamic,
};
