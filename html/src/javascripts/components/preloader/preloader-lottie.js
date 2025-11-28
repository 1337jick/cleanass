import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import Preloader from 'components/preloader/preloader';

import lottie from 'lottie-web';

/**
 * Intro preloader runs lottie animation and then starts intro animation
 */
export default class PreloaderLottie extends Preloader {
    static get Defaults() {
        return $.extend({}, Preloader.Defaults, {
            // Lottie JSON file path
            animation: '/assets/lottie/preloader/data.json',

            // Animation max speed
            animationMaxSpeed: 1,
        });
    }

    constructor($container, opts) {
        super($container, opts);
        this.isPlaying = false;
        this.isReady = false;
        this.initAnimation();
    }

    show() {
        super.show();

        if (!this.animation) {
            this.initAnimation(false);
        }
    }

    /**
     * Start preloading content
     */
    preload() {
        super.preload();
        this.initAnimation(true);
    }

    /**
     * Returns lottie render settings
     *
     * @returns {object} lottie render settings
     * @protected
     */
    getLottieSettings() {
        return {};
    }

    /**
     * Initialize and start lottie animation
     *
     * @param {boolean} [run=true] Run animation
     * @protected
     */
    initAnimation(run = true) {
        this.animationSpeed = this.options.animationMaxSpeed;
        this.timeRemaining = 0;

        if (!this.animation) {
            const animation = (this.animation = lottie.loadAnimation({
                container: this.$container.find('.preloader__content__animation').get(0),
                renderer: 'svg',
                autoplay: false,
                loop: false,
                path: this.options.animation,
                rendererSettings: this.getLottieSettings(),
            }));

            if (run !== false) {
                animation.addEventListener('data_ready', this.handleAnimationReady.bind(this));
                animation.addEventListener('DOMLoaded', this.playAnimation.bind(this));
            }

            animation.goToAndStop(0, true);
            animation.addEventListener('complete', this.handleAnimationComplete.bind(this));
        } else if (run) {
            this.handleAnimationReady();
            this.playAnimation();
        }
    }

    /**
     * Handle animation ready event
     * Set correct animation speed
     *
     * @protected
     */
    handleAnimationReady() {
        this.updateAnimationSpeed(this.timeRemaining);
    }

    /**
     * Reset animation, either play or pause
     *
     * @protected
     */
    playAnimation() {
        this.animation.goToAndPlay(0, true);
    }

    /**
     * Handle animation completion
     *
     * @protected
     */
    handleAnimationComplete() {
        this.complete();
    }

    /**
     * Handle resource preload progress event
     * Update animation speed based on remaining time
     *
     * @protected
     */
    handleProgress(data) {
        super.handleProgress(data);

        // Delay to prevent error if progress is called immediatelly when preloading starts
        requestAnimationFrame(() => {
            this.updateAnimationSpeed(data.timeRemaining);
        });
    }

    /**
     * Handle resource preload complete event
     *
     * @protected
     */
    handleComplete() {
        this.updateAnimationSpeed(0);

        // Waiting for animation to complete, instead of immediatelly calling it,
        // that's done in handleAnimationComplete()
    }

    /**
     * Update animation speed based on remaining time of resource preloading
     *
     * @param {number} timeRemaining Time remaining in ms
     * @protected
     */
    updateAnimationSpeed(timeRemaining) {
        const animation = this.animation;
        const animDuration = animation.getDuration(true);

        this.timeRemaining = timeRemaining;

        if (animDuration) {
            const animRemaining = ((animDuration - animation.currentFrame) / animation.frameRate) * 1000;
            const animationMaxSpeed = this.options.animationMaxSpeed;
            this.animationSpeed = Math.min(animationMaxSpeed, timeRemaining ? animRemaining / timeRemaining : animationMaxSpeed);

            if (this.animationSpeed) {
                animation.setSpeed(this.animationSpeed);
            }
        }
    }

    /**
     * Handle hide animation completion
     * Reset animation
     *
     * @protected
     */
    afterHide() {
        // Reset animation to the beginning
        this.animation.goToAndStop(0, true);

        super.afterHide();
    }
}

$.fn.preloaderLottie = createPlugin(PreloaderLottie);
