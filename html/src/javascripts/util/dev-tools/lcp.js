import { onLCP } from 'web-vitals';
import { ENABLED, LCP_ENABLED } from 'config/dev-tools';
import { log } from 'util/dev-tools/util/group';

/**
 * Outputs LCP metrics
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && LCP_ENABLED) {
    // Measure and log LCP as soon as it's available.
    onLCP((...args) => {
        log('info', 'Largest Contentful Paint', ...args);
    });
}
