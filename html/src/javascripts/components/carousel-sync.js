import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import ResponsiveComponent from 'components/responsive-component';
import 'util/jquery/find-element';

/**
 * Component synchronizes multiple carousels
 */
class CarouselSync extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Selector to find carousel with which to sync
            selector: '.js-carousel-sync',

            // Media query for which component is enabled
            enableMq: 'md-up',
        });
    }

    /**
     * Initialize components
     * Called during constructor
     *
     * @protected
     */
    init() {
        const $container = this.$container;
        this.syncing = false;

        this.clearMovement = this.clearMovement.bind(this);
        this.moving = false;
        this.movingTimer = null;

        // Delay to make sure carousels are initialized
        requestAnimationFrame(() => {
            this.$carousels = $container.findElement(this.options.selector) || $();
            this.$carousels.on('move.carousel', this.handleMove.bind(this)).on('change.carousel', this.handleChange.bind(this));
        });
    }

    /**
     * Track movement and save if there is a movement
     *
     * @protected
     */
    trackMovement() {
        this.moving = true;

        if (this.movingTimer) {
            clearTimeout(this.movingTimer);
        }
        this.movingTimer = setTimeout(this.clearMovement, 60);
    }

    /**
     * Reset movement tracking
     *
     * @protected
     */
    clearMovement() {
        this.moving = false;
        this.movingTimer = null;
    }

    /**
     * On carousel movement update all other carousels
     *
     * @param {object} event Event object
     * @protected
     */
    handleMove(event) {
        if (!this.syncing) {
            this.syncing = true;
            const $carousel = $(event.target);

            this.trackMovement();
            this.moveCarousels($carousel);

            requestAnimationFrame(() => {
                this.syncing = false;
            });
        }
    }

    /**
     * On carousel change update all other carousels
     *
     * @param {object} event Event object
     * @param {object} data Event data object
     * @protected
     */
    handleChange(event, data) {
        if (!this.syncing && !this.moving) {
            this.syncing = true;
            const $carousel = $(event.target);
            const $carousels = this.$carousels.not($carousel);

            $carousels.carousel('swap', data.index);
            this.moveCarousels($carousel);

            requestAnimationFrame(() => {
                this.syncing = false;
            });
        }
    }

    /**
     * Move all carousels based on source carousel position
     *
     * @param {object} $source Source carousel
     * @protected
     */
    moveCarousels($source) {
        const $carousels = this.$carousels.not($source);
        const sourceCarousel = $source.carousel('instance');

        for (let i = 0; i < $carousels.length; i++) {
            const $target = $carousels.eq(i);
            const targetCarousel = $target.carousel('instance');

            if (targetCarousel) {
                targetCarousel.move({
                    // Argument is slider instance, but only "details" method is used
                    details: function (targetCarousel) {
                        const targetDetails = targetCarousel.slider.details();
                        const sourceDetails = sourceCarousel.slider.details();

                        // Overwrite widthOrHeight and position properties with values
                        // matching target slider
                        return Object.assign({}, sourceDetails, {
                            widthOrHeight: targetDetails.widthOrHeight,
                            position: (sourceDetails.position / sourceDetails.widthOrHeight) * targetDetails.widthOrHeight,
                        });
                    }.bind(this, targetCarousel),
                });
            }
        }
    }
}

$.fn.carouselSync = createPlugin(CarouselSync);
