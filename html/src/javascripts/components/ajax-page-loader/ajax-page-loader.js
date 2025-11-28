/* global process */
import barba from '@barba/core';

import $ from 'common/jquery';
import 'common/js-plugins';

import barbaJSPlugins from './plugins/js-plugins';
import barbaHead from './plugins/head';
import barbaAnalytics from './plugins/analytics';
import barbaCache from './plugins/cache';

// Fix history 'scroll' position since we use LocomotiveScroll
import './utils/history-add';

// Overwrite request function to add 'X-Requested-With' header
import './utils/request';

// Configuiration
import { TIMEOUT, CLEAR_CACHE_URLS, IGNORE_CACHE_URLS, DISABLE_TRANSITION_ATTRIBUTE, DISABLE_PREFETCH_ATTRIBUTE, DEBUG } from 'config/ajax-page-loader';

export default function AjaxPageLoader() {
    if ($('[data-barba="container"]').length) {
        barba.use(barbaHead);
        barba.use(barbaAnalytics);
        barba.use(barbaJSPlugins);
        barba.use(barbaCache({ clearCacheUrls: CLEAR_CACHE_URLS }));

        barba.init({
            // Increase timeout to prevent page from reloading
            timeout: TIMEOUT,

            // Transitions
            transitions: barba.transitionsWaiting || [],

            // List of URLS which shouldn't be cached
            cacheIgnore: IGNORE_CACHE_URLS,

            // Disable ajax page loading if link has data-ajax-page-ignore attribute or event is prevented
            prevent: (param) => {
                if (param.event.type && (param.event.type === 'mouseover' || param.event.type === 'touchstart')) {
                    // Disable prefetch if link has data-ajax-page-ignore-prefetch attribute or it's in IGNORE_CACHE_URLS list
                    const ignore = param.el.getAttribute(DISABLE_PREFETCH_ATTRIBUTE);
                    const href = param.el.getAttribute('href') || '';
                    const hrefNoHash = href.replace(/#.*/, '');

                    // Disable prefetch of hash links
                    if (href[0] === '#' || (hrefNoHash || '/') === document.location.pathname) {
                        return true;
                    }

                    // Disable prefetch on slow networks ECTs < 3g
                    if (navigator.connection && (navigator.connection.effectiveType === 'slow-2g' || navigator.connection.effectiveType === '2g')) {
                        return true;
                    }

                    // Disable prefetch on low end device which is device with memory <= 2GB
                    if (navigator.deviceMemory && navigator.deviceMemory <= 2) {
                        return true;
                    }

                    return ignore || ignore === '' || (href && barba.cache.checkHref(href));
                } else {
                    // Click
                    const ignore = param.event.defaultPrevented || param.el.getAttribute(DISABLE_TRANSITION_ATTRIBUTE);
                    return ignore || ignore === '';
                }
            },

            // Use if after page transition page just reloads to previous one; that's caused by JS error
            debug: DEBUG && process.env.NODE_ENV === 'development',
        });
    } else {
        // Init plugins immediately
        barbaJSPlugins.once();
    }
}
