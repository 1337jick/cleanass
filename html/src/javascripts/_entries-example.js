/*
 * All files listed in here are created / compiled and additionally
 * example/shared.js is automatically created, which contains all common JS (chunks / modules imported from more than 1 entry files).
 * Common files for all examples are in modules/example/common.js
 */
// prettier-ignore
module.exports = {
    // Example page scripts
    'example-form': [
        './modules/example/common',

        './components/form/input-state',
        './components/form/input-honeypot',
        './components/form/input-textarea-event',
        './components/form/ajax-form',
        './components/form/ajax-form-multipart',
        './components/form/input-password',
        './components/form/input-range',
        './components/form/input-mask',
        './components/form/utm-data',
        './components/form/page-pathname',
        './components/accordion',
        './components/tabs',
    ],
    'example-accordion-tabs': [
        './modules/example/common',

        './components/tabs',
        './components/accordion',
    ],
    'example-ajaxlist': [
        './modules/example/common',

        './components/form/input-state',
        './components/ajaxlist',
    ],
    'example-carousel': [
        './modules/example/common',

        './components/carousel',
        './components/carousel-sync',
    ],
    'example-map': [
        './modules/example/common',

        './components/map/map',
    ],
    'example-client-side-templates': [
        './modules/example/common',

        './components/form/input-state',
        './modules/example/example-client-side-templates/component',
    ],
    'example-grid': [
        './modules/example/common',

        './modules/example/example-grid/grid-generator',
    ],
    'example-table-mobile': [
        './modules/example/common',

        './components/table-mobile',
    ],
    'example-reveal': [
        './modules/example/common',

        './util/animation/reveal',
        './modules/example/example-reveal/title-animation',
    ],
    'example-video': [
        './modules/example/common',

        './components/video-auto-play',
    ],
    'example-video-player': [
        './modules/example/common',

        './components/carousel',
        './components/video-player/video-player',
    ],
    'example-button': [
        './modules/example/common',

        './components/button',
        './components/svg-length',
    ],
    'example-parallax': [
        './modules/example/common',

        './components/parallax-patterns',
        './components/sticky-slider',
        './modules/hide-header',
    ],
    'example-content-animation': [
        './modules/example/common',

        './components/content-animation/index',
        './components/mobile-scrollable',
        './modules/example/example-content-animation/generate-items',
    ],
    'example-sticky': [
        './modules/example/common',

        './components/parallax-patterns',
        './components/sticky-bottom',
        './modules/hide-header',
    ],
    'example-sticky-slider': [
        './modules/example/common',

        './components/sticky-slider',
        './modules/hide-header',
    ],
    'example-mobile-scrollable': [
        './modules/example/common',

        './components/mobile-scrollable',
        './components/content-animation/index',
    ],
    'example-protected-link': [
        './modules/example/common',

        './components/protected-link',
    ],
    'example-spacing': [
        './modules/example/common',

        './modules/example/example-spacing/spacing-size',
    ],
    'example-favourites': [
        './modules/example/common',

        './components/tabs',
        './components/form/input-state',
        './components/form/ajax-form',
        './components/favourite/favourite',
        './components/favourite/favourite-list',
        './components/favourite/favourite-counter',
        './components/favourite/favourite-download',
        './components/favourite/favourite-form',
    ],

    'example-plan': [
        './modules/example/common',

        './components/form/input-state',
        './components/content-animation/index',

        './components/tooltip/tooltip-lazy',
        './components/popover/popover-lazy',
        './components/plan/plan-lazy',

        './modules/example/example-plan/filters-playground',
    ],

    'example-cursor': [
        './modules/example/common',

        './components/sticky-slider',

        './components/carousel',

        './components/cursor',

        './modules/example/example-plan/filters-playground',
    ],

    'example-generated-image-list': [
        './modules/example/common',

        './modules/example/example-generated-image-list/index',
    ],

    'example-page-transition': [
        './modules/example/common',
        './modules/example/example-page-transition/transition-custom',
        './modules/example/example-page-transition/transition-section',
        './components/ajax-page-loader/transitions/section-next',
        './components/ajax-page-loader/transitions/section-previous',
    ],

    'example-section-animation': [
        './modules/example/common',
        './modules/example/example-section-animation/toggle-sticky-layer',
        './modules/example/example-section-animation/toggle-sticky-scroll-through',
        './components/parallax-patterns',
    ],

    'example-landing': [
        './modules/example/common',

        './util/animation/reveal',
        './modules/example/example-reveal/title-animation',
        './modules/sticky-header',
    ],

    // 'twig': [
    //     './modules/example/common',
    //     './twig',
    // ],

    // 'shared-example.js' will not be executed by itself, we need a separate script file which will call './modules/example/common'
    // If page doesn't have a sepcific .js file, then this 'example-blank.js' should be used
    'example-blank':             [
        './modules/example/common',
    ],
};
