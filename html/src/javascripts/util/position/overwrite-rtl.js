import { platform } from '@floating-ui/dom';

/**
 * Overwrite RTL detection
 * Original function calculates RTL direction on each frame because and that triggers style recalculation.
 * We can just cache it once because language won't change.
 */
platform.isRTL = (function () {
    if (document.documentElement.dir === 'rtl') {
        return () => true;
    } else {
        return () => false;
    }
})();
