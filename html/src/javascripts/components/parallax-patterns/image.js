// Move distance in reality is 2x larger because it's in range [-distance, distance]
const MOVE_DISTANCE_REGULAR = 20;
const MOVE_DISTANCE_STICKY = 10;
const SCALE_BACKGROUND = 1.2;
const SCALE_IMAGE = 1.1;

function backgroundMoveParallax (distanceSticky, distanceRegular) {
    return function () {
        const $container = this.$container;
        const isUnderPrevious = $container.closest('.sticky--under-previous').length;
        const isUnderNext = $container.closest('.sticky--under-next').length;

        // Sticky slider is used for horizontal scrolling
        const direction = this.$container.closest('.sticky-slider').length ? 'x' : 'y';
        const directionProperty = direction === 'x' ? 'translateX' : 'translateY';

        const constraints = this.constraintsCache;
        const elementSize = constraints.elementSize;

        if (elementSize < constraints.viewportSize) {
            // Element is smaller than viewport
            // Workaround, make IMG larger, between viewport size and actual element size
            const targetSize = (this.targetSize = ~~((elementSize + constraints.viewportSize) / 2));
            const sizeDiff = (targetSize - elementSize) / targetSize * 100;

            // Cache it
            this.targetSize = targetSize;

            return {
                'clamp': false,
                'parallax-100-100': {
                    transform: `${directionProperty}(${-sizeDiff}%)`,
                },
                'parallax-0-0': {
                    transform: `${directionProperty}(0%)`,
                },
            };
        } else {
            this.targetSize = null;

            if (isUnderPrevious && isUnderNext) {
                return {
                    'parallax-0-0': {
                        transform: `${directionProperty}(${distanceSticky}%)`,
                    },
                    'parallax-100-100': {
                        transform: `${directionProperty}(${-distanceSticky}%)`,
                    },
                };
            } else if (isUnderPrevious) {
                return {
                    'parallax-0-0': {
                        transform: `${directionProperty}(${distanceSticky}%)`,
                    },
                    'parallax--100-0': {
                        transform: `${directionProperty}(0%)`,
                    },
                    'parallax-0-100': {
                        transform: `${directionProperty}(${distanceRegular}%)`,
                    },
                };
            } else if (isUnderNext) {
                return {
                    'parallax-100-0': {
                        transform: `${directionProperty}(${-distanceRegular}%)`,
                    },
                    'parallax-0-0': {
                        transform: `${directionProperty}(0%)`,
                    },
                    'parallax-100-100': {
                        transform: `${directionProperty}(${-distanceSticky}%)`,
                    },
                };
            } else {
                return {
                    'parallax-100-0': {
                        transform: `${directionProperty}(${-distanceRegular}%)`,
                    },
                    'parallax-0-100': {
                        transform: `${directionProperty}(${distanceRegular}%)`,
                    },
                };
            }
        }
    };
}

function backgroundMoveResetSize () {
    if (this.targetSize) {
        this.$container.css('width', '').css('height', '');
    }
}

function backgroundMoveApplySize () {
    if (this.targetSize) {
        const direction = this.$container.closest('.sticky-slider').length ? 'x' : 'y';
        this.$container.css(direction === 'x' ? 'width' : 'height', this.targetSize);
    }
}

function backgroundScaleParallax (scale) {
    return function () {
        const $container = this.$container;
        const isUnderPrevious = $container.closest('.sticky--under-previous').length;
        const isUnderNext = $container.closest('.sticky--under-next').length;

        return {
            [isUnderPrevious ? 'parallax-0-0' : 'parallax-100-0']: {
                transform: `scale(${scale})`,
            },
            [isUnderNext ? 'parallax-100-100' : 'parallax-0-100']: {
                transform: 'scale(1)',
            },
        };
    };
}


/*
 * Image parallax patterns
 */
$.extend($.fn.parallax.patterns, {
    /**
     * Move image inside of itself (as if through mask)
     * Use together with _parallax-image-move.scss "parallax-image-move" classname
     */
    imageMove: {
        clamp: true,
        enableMq: 'md-up',
        measureSelector: 'picture',

        parallax: function () {
            const $image = this.$container;
            const $measure = this.$measure;
            const direction = $image.closest('.sticky-slider').length ? 'x' : 'y';
            const directionProperty = direction === 'x' ? 'translateX' : 'translateY';
            const imageHeight = direction === 'x' ? $image.width() : $image.height();
            const measureHeight = direction === 'x' ? $measure.width() : $measure.height();

            // If element is not visible, then imageHeight will be 0, which causes an error when
            // dividing by it
            const sizeDiff = imageHeight ? ((imageHeight - measureHeight) / imageHeight) * 100 : 0;

            return {
                'parallax-100-0': {
                    transform: `${directionProperty}(${-sizeDiff}%)`,
                },
                'parallax-0-100': {
                    transform: `${directionProperty}(0%)`,
                },
            };
        },
    },

    /*
     * Scale image when scrolling
     */
    imageScale: {
        clamp: true,
        enableMq: null,
        measureSelector: 'picture',

        parallax: backgroundScaleParallax(SCALE_IMAGE),
    },

    /**
     * Move background which covers full viewport height
     * From Springs project
     */
    backgroundMove: {
        clamp: true,
        measureSelector: ($container) => {
            const $sticky = $container.closest('.sticky');
            return $sticky.length ? $sticky : $container.closest('picture');
        },

        parallax: backgroundMoveParallax(MOVE_DISTANCE_STICKY, MOVE_DISTANCE_REGULAR),

        // Reset and apply size of background image if needed
        reset: backgroundMoveResetSize,
        apply: backgroundMoveApplySize,
    },

    /**
     * Move background which covers full viewport height
     * From Springs project
     */
    backgroundMoveRegular: {
        clamp: true,
        measureSelector: ($container) => {
            const $sticky = $container.closest('.sticky');
            return $sticky.length ? $sticky : $container.closest('picture');
        },

        // When background is sticky and under previous/next, then move it more (like regular image)
        parallax: backgroundMoveParallax(MOVE_DISTANCE_REGULAR, MOVE_DISTANCE_REGULAR),

        // Reset and apply size of background image if needed
        reset: backgroundMoveResetSize,
        apply: backgroundMoveApplySize,
    },

    /**
     * Scale background which covers full viewport height
     * From Springs project
     */
    backgroundScale: {
        clamp: true,
        measureSelector: ($container) => {
            const $sticky = $container.closest('.sticky');
            return $sticky.length ? $sticky : $container.closest('picture');
        },

        parallax: backgroundScaleParallax(SCALE_BACKGROUND),
    },
});
