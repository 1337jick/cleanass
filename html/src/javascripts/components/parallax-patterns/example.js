/*
 * Example parallax patterns
 *
 * Pattern options:
 * - clamp: optional, boolean, default false
 * - enableMq - optional, media query string, eg 'sm-down', 'md-up', default null
 * - measureSelector - optional, selector for the element to measure, default null
 * - debug - optional, enable debugger for this group, boolean, default false
 * - easing - optional, easing function, default null
 *
 * - init - optional, callback function, called when the group is initialized, default null
 * - update - optional, callback function, called when the group is updated, called on every update, default null
 * - enter - optional, callback function, called when the group enters range, default null
 * - leave - optional, callback function, called when the group leaves range, default null
 * - reset - optional, callback function, called when the group is reset, called on viewport resize, etc., default null
 * - apply - optional, callback function, called when the group is applied, called after reset, default null
 */
$.extend($.fn.parallax.patterns, {
    /*
     * Simple example animation
     * blockMultiplier option is set in HTML as:
     *     data-parallax-block-multiplier="2"
     */
    block: function () {
        const multiplier = this.options.blockMultiplier || 1;
        const direction = this.$container.closest('.sticky-slider').length ? 'x' : 'y';
        const directionProperty = direction === 'x' ? 'translateX' : 'translateY';

        return {
            'parallax-100-50': {
                transform: `${ directionProperty }(${multiplier * 5}vmax)`,
            },
            'parallax-0-50': {
                transform: `${ directionProperty }(${multiplier * -5}vmax)`,
            },
        };
    },

    // Alternative syntax, without a function
    // Doesn't work properly in sticky-slider
    /*
    block: {
        'parallax-100-50': {
            transform: `translateY(5vmax)`
        },
        'parallax-0-50': {
            transform: `translateY(-5vmax)`
        }
    },
    */

    // Enable debugging during development
    /*
    block: {
        debug: true,

        'parallax-100-50': {
            transform: `translateY(5vmax)`
        },
        'parallax-0-50': {
            transform: `translateY(-5vmax)`
        }
    },
    */

    // Sticky layer clip
    // Used in /examples/example-sticky-layers page
    stickyLayerClip: {
        clamp: true,
        enableMq: 'md-up',
        measureSelector: '.sticky',

        'parallax--50-0': {
            'clip-path': 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
            easing: 'easeInOutQuad',
        },
        'parallax--150-0': {
            'clip-path': 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
        },
    },

    /**
     * Box clip
     */
    stickyLayerBoxClip: {
        clamp: true,
        enableMq: 'md-up',
        measureSelector: '.sticky',

        'parallax-0-0': {
            'clip-path': 'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)',
        },
        'parallax--50-0': {
            'clip-path': 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        },
        'parallax--100-0': {
            'clip-path': 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
        },
    },

    stickyLayerTitleMove: {
        clamp: true,
        enableMq: 'md-up',
        measureSelector: '.sticky',

        'parallax--50-0': {
            transform: 'translateY(0svh) translateY(0%)',
            easing: 'easeInOutQuad',
        },
        'parallax--135-0': {
            transform: 'translateY(-50svh) translateY(50%)',
        },
        'parallax--200-0': {
            transform: 'translateY(-50svh) translateY(50%)',
            easing: 'easeInQuad',
        },
        'parallax--300-0': {
            transform: 'translateY(-100svh) translateY(0%)'
        },
    }
});
