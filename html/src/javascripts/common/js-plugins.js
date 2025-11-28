/* global process */
import $ from 'common/jquery';

// Library to attach jQuery plugins to elements with data-plugin attribute
import 'jquery-app';

/**
 * Call plugins which should initialized on page load
 */
function initializePagePlugins({ isPageLoadEvent = false, isAjaxPageLoadEvent = false }) {
    if (isPageLoadEvent || isAjaxPageLoadEvent) {
        // Set scrollable content for smooth scrolling
        // Using -1 to get last item in the collection (last which was added)
        const $pageContent = $('.js-page-content').eq(-1);
        const smoothScrollDisabled = $pageContent.data('smoothScrollerDisabled');

        if (!smoothScrollDisabled && $.fn.scroller) {
            $('body').scroller('setScrollableContent', $pageContent.eq(0).parent());
        }
    }
}

/**
 * Call plugins on an element
 */
// eslint-disable-next-line
function initializeElementPlugins($el, { isPageLoadEvent = false, isAjaxPageLoadEvent = false }) {
    // jQuery plugins, data-plugin="..."
    $el.app();
}

/**
 * Initiailize plugins
 *
 * - Initializes plugins, data-plugin="..."
 * - Fixes SVG icons for older browsers
 * - Fixes object-fit CSS property
 * - Updates smooth scroller content
 *
 * @param {object} [options] Options
 * @param {boolean} [options.isPageLoadEvent=false] Method was called during ajax or normal page load
 * @param {boolean} [options.isAjaxPageLoadEvent=false] Method was called during ajax page load
 * @param {boolean} [options.pagePluginsOnly=false] Call only page plugins, not element plugins
 */
$.fn.plugins = function (options = {}) {
    const isPageLoadEvent = options.isPageLoadEvent || false;
    const isAjaxPageLoadEvent = options.isAjaxPageLoadEvent || false;
    const pagePluginsOnly = options.pagePluginsOnly || false;

    if (process.env.NODE_ENV !== 'development') {
        initializePagePlugins({ isPageLoadEvent, isAjaxPageLoadEvent });

        if (!pagePluginsOnly) {
            initializeElementPlugins(this, { isPageLoadEvent, isAjaxPageLoadEvent });
        }
    } else {
        // In development mode output an error if something goes wrong
        try {
            initializePagePlugins({ isPageLoadEvent, isAjaxPageLoadEvent });

            if (!pagePluginsOnly) {
                initializeElementPlugins(this, { isPageLoadEvent, isAjaxPageLoadEvent });
            }
        } catch (err) {
            console.error(err);
        }
    }

    return this;
};
