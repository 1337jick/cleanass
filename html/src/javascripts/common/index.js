/* global process */
if (process.env.NODE_ENV === 'development') {
    if (detect.isBrowserMessageTestMode() || document.location.search.includes('browser-message=true')) {
        // Throw error in test mode to simulate missing JS
        throw new SyntaxError('Browser message test mode is active, this error is thrown to simulate IE11 by preventing rest of the JS from executing');
    }
}

// Service worker, comment out following line to disable service-worker
import 'common/service-worker';

// Expose jQuery
import $ from 'common/jquery';
import 'util/jquery/global-eval-fix';
import 'common/js-plugins';

// Components / Modules
import 'util/lazy';
import 'util/jquery/returnkey';
import 'components/cookie-consent';
import 'components/themed';
import 'modules/sticky-header';

// Preloader
import preload from 'util/preload/preload';

// Smooth scroll, comment out to disable smooth scroll
import 'components/smooth-scroll/jquery-methods';
import 'components/smooth-scroll/jquery-scroll-to-animated';
import 'components/smooth-scroll/index';

// Saves tags for sending to the contact form
import 'components/form/utm-save';

// Parallax
// import 'components/parallax-patterns';

// Appear animations, uncomment to enable them
// import 'util/animation/reveal';

// iOS polyfills / fixes
// IMPORTANT! Use only if you know you need this
// import 'util/polyfill/mobile-prevent-zoom';
import 'util/polyfill/request-idle-callback';

// Ajax page loading
// Comment out this line to disable ajax page loading
import AjaxPageLoader from 'components/ajax-page-loader/ajax-page-loader';
import USE_AJAX_PAGE_LOADER from 'components/ajax-page-loader/use-ajax-page-loader';

// Feature / browser detection
import detect from 'util/detect';

/*
 * Promise, which is resolved once heading custom font is loaded
 */

// import FontFaceObserver from 'fontfaceobserver';

// const fontGilroy = new FontFaceObserver('Gilroy');

// $.fontsready = Promise.all([
//     fontGilroy.load()
// ]).catch(function () {
//     // eslint-disable-next-line
//     console.debug(arguments);

//     // Set as complete
//     return true;
// });

/*
 * Hover support classname for CSS
 */

const $html = $(document.documentElement);
if (!detect.hasHoverSupport()) {
    $html.removeClass('has-hover').addClass('no-hover');
}

/*
 * Add class marking that page has loaded
 * Used to prevent flash of unstyled content in Firefox
 */

$html.removeClass('not-ready').addClass('is-ready');

/*
 * Fix iOS zooming in when input is focused if font-size < 16px
 * This fix is not needed for Android devices because it blocks user from manually zooming in
 * This fix doesn't prevent user from manually zooming in
 */

if (detect.isIOS()) {
    const $viewport = $('meta[name="viewport"]');
    $viewport.attr('content', $viewport.attr('content') + ', maximum-scale=1');
    $html.addClass('is-ios');
}

/*
 * Debug mode
 */

if (process.env.NODE_ENV === 'development') {
    $.app.settings.debug = 'error';
}

// Debug / dev tools
import 'util/dev-tools/index';

// Call plugins
$(() => {
    if (typeof AjaxPageLoader === 'function' && USE_AJAX_PAGE_LOADER) {
        // Initialize ajax loader which will handle ajax navigation, preloading, etc.
        new AjaxPageLoader();
    } else {
        // Preload intro image and then rest of the content
        preload($('.js-page-content-wrapper'), null, { tag: ['intro', 'default', 'invisible'] });

        // Initialize plugins
        $('body').plugins({
            isPageLoadEvent: true,
            isAjaxPageLoadEvent: false,
        });
    }
});
