/* global process */
import { USE_SERVICE_WORKER_IN_DEVELOPMENT_MODE } from 'config/service-worker';

/*
 * Load service worker, for offline support
 * Actual service worker is in html/src/static/sw.js
 */

if ('serviceWorker' in navigator) {
    // Use the window load event to keep the page load performant
    window.addEventListener('load', () => {
        // Skip service worked in development mode
        if (process.env.NODE_ENV !== 'development' || USE_SERVICE_WORKER_IN_DEVELOPMENT_MODE) {
            navigator.serviceWorker.register('/sw.js');
        } else {
            // In development mode unregister service worker
            navigator.serviceWorker.ready.then((registration) => {
                registration.unregister();
            });
        }
    });
}
