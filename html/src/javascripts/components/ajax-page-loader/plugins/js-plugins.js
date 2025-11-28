import $ from 'common/jquery';
import 'common/js-plugins';
import preload from 'util/preload/preload';

/*
 * Initialize JS plugins
 */
export default {
    install(barba) {
        this.barba = barba;
    },
    init() {
        this.barba.hooks.once(this.once.bind(this));
        this.barba.hooks.after(this.after.bind(this));
    },

    // Initial page load event, only when browser loads page
    // for first time, ignored on ajax load
    once() {
        // If there is a visible preloader then delay page level plugin initialization
        // until preloader is done to make sure animations start when preloader is being hidden
        const $preloader = $('.js-preloader, .js-preloader-transition')
            .not('.modal .js-preloader, .modal .js-preloader-transition')
            .not('.is-hidden');

        if ($preloader.length) {
            // Initialize only page level plugins (eg. smooth scroll), not element plugins
            $('body').plugins({
                isPageLoadEvent: true,
                isAjaxPageLoadEvent: false,
                pagePluginsOnly: true,
            });

            $preloader
                .one('complete.preloader', () => {
                    // Initialize element plugins after preloader has completed
                    $('body').plugins({
                        isPageLoadEvent: true,
                        isAjaxPageLoadEvent: false,
                    });
                })
                .app();
        } else {
            $('body').plugins({
                isPageLoadEvent: true,
                isAjaxPageLoadEvent: false,
            });

            // Preload intro image and then rest of the content
            preload($('.js-page-content-wrapper'), null, { tag: ['intro', 'default', 'invisible'] });
        }
    },

    // After new page has been loaded using ajax and shown, initialize
    // JS
    after() {
        // Using raf to make sure this is called after animation 'after'
        requestAnimationFrame(() => {
            $('body').plugins({
                isPageLoadEvent: true,
                isAjaxPageLoadEvent: true,
            });

            // After plugins has been intiialized scroll to hash
            $('body').scroller('scrollToHash', true);
        });
    },
};
