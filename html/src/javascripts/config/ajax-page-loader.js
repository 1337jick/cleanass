/* global process */

// List of transitions
import 'components/ajax-page-loader/transitions/modal-in';
import 'components/ajax-page-loader/transitions/modal-fade';
import 'components/ajax-page-loader/transitions/tabs';
import 'components/ajax-page-loader/transitions/fade';
import 'components/ajax-page-loader/transitions/loader';

// Ajax page loader enabled
// Defined in .env file as FRONTEND_FEATURE_USE_AJAX_PAGE_LOADER
export const ENABLED = process.env.useAjaxPageLoader;

// Default transition name
export const DEFAULT_TRANSITION = 'loader';

// Link attribute which is used to specify specific transition which will be used when
// user clicks the link
export const CUSTOM_TRANSITION_ATTRIBUTE = 'data-ajax-page-transition';

// List of page URLs which when visited should clear cache, eg. logout
export const CLEAR_CACHE_URLS = ['/logout'];

// List of page URLs which shouldn't be cached, instead reloading each time page is visited
// See https://barba.js.org/docs/advanced/strategies/#Cache
// Regex like syntax is supported, barba uses https://www.npmjs.com/package/path-to-regexp internally to
// convert paths into regexes
export const IGNORE_CACHE_URLS = [];

// Links with this attribute will not use ajax page loading, it will work like regular link
export const DISABLE_TRANSITION_ATTRIBUTE = 'data-ajax-page-ignore';

// Links with this attribute will start loading page only when link is clicked, by default
// it's loaded when user hovers the link
export const DISABLE_PREFETCH_ATTRIBUTE = 'data-ajax-page-ignore-prefetch';

// Barba.js timeout, if barba.js can't retrievew page during the timeout hard reload of the page will be used.
// Increase timeout to prevent page from reloading on for extremely slow servers / connections
export const TIMEOUT = 20000;

// List of stylesheet URLs or regexes which will be matched against stylesheet URLs
// Stylesheets matching the URL won't be removed when navigating between pages
export const PRESERVE_STYLESHEETS = [
    // Comagic
    {
        href: /comagic\.ru/,
    },

    // Pinterest
    // {
    //     content: /\.PIN_/,
    // }
];

// Output debug info
// Debug info is never outputed in production
export const DEBUG = false;
