/**
 * iOS doesn't respect "user-scalable=no" and while they do it
 * for accessibility reasons there are use cases where we do want to
 * prevent user scaling.
 *
 * Use only if you know you need this!!!
 */

import detect from 'util/detect';

if (detect.isIOS()) {
    /**
     * Prevent scaling using pinch if current scale is already 1
     */
    let lastKnownScale = null;

    const handleTouchEvent = function (event) {
        lastKnownScale = event.scale;
    };

    const handleTouchMove = function (event) {
        if (event.scale !== 1) {
            if (lastKnownScale === 1) {
                event.preventDefault();
            }
        } else if (event.scale === 1) {
            lastKnownScale = 1;
        }

        lastKnownScale = event.scale;
    };

    document.addEventListener('touchstart', handleTouchEvent, { passive: false });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });

    /**
     * Disable double-tap which on iOS will zoom-in element
     */

    let lastTouchTime = 0;

    const handleTouchTap = function (event) {
        const now = Date.now();

        if (now - lastTouchTime <= 400) {
            event.preventDefault();
        }

        lastTouchTime = now;
    };

    document.addEventListener('touchend', handleTouchTap, false);
}
