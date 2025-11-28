import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import responsive from 'util/responsive';
import InView from 'util/jquery/inview';
import detect from 'util/detect';
import 'util/jquery/destroyed';
import PropertyAnimation from 'util/animation/property-animation';

import preload from 'util/preload/preload';

const EVENT_SHOW = 'open.preloader';
const EVENT_SHOWN = 'opened.preloader';
const EVENT_CLOSE = 'close.preloader';
const EVENT_CLOSED = 'closed.preloader';

const EVENT_COMPLETE = 'complete.preloader';
const EVENT_PROGRESS = 'progress.preloader';

// Hash to skip preloader, used for debugging
const DEBUG_SKIP_PRELOADER_HASH = 'skip-preloader';

const DEFAULT_TAGS = ['intro', 'default', 'invisible'];

/**
 * Preloader component shows preloader, preload content and then hides preloader
 */
export default class Preloader {
    static get Defaults() {
        return {
            // Use preloader only when matches media query
            // Either 'media-query-name' or false
            enableMq: 'md-up',

            // Content element or selector which needs to be preloaded
            // Modals are automatically detected
            content: '',

            // Minimum time delay before preloader is hidden
            minDelay: 0,

            // Animation which to use to hide preloader
            animationNameIn: 'fade-in',
            animationNameOut: 'fade-out',

            // Call $.fn.reveal plugin
            // Either false, true or an object with properties
            reveal: true,

            // Automatically start preloading
            autoPreload: true,

            // Automatically hiden after preloading
            autoHide: true,

            // Tags to preload
            tags: ['intro'],
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$content = null;
        this.preloadTimerStart = null;
        this.preloadTimerHandle = null;
        this.preloadIntervalHandle = null;
        this.completeTimerHandle = null;
        this.preloadState = null;
        this.isLoading = false;
        this.abortController = null;

        this.readyPromiseResolve = null;
        this.readyPromise = new Promise((resolve) => (this.readyPromiseResolve = resolve));
        this.progress = new PropertyAnimation({ progress: 0 }, {
            strength: 0.075,
            update: this.updateProgress.bind(this)
        });

        $container.on('destroyed', this.destroy.bind(this));
        this.setOptions(opts);
    }

    /**
     * Set options
     * This method is also called if .preload({}) is called multiple times on the
     * same element
     *
     * @param {object} opts Options
     */
    setOptions(opts) {
        $.extend(this.options, opts);
        this.$content = this.getContent();

        if (this.inview) {
            this.inview.destroy();
            this.inview = null;
        }

        if (this.options.autoPreload) {
            this.inview = new InView(this.$container, {
                enter: this.preload.bind(this),
                destroyOnEnter: true,
            });
        }
    }

    /**
     * Find content which needs to be preloaded
     *
     * @returns {JQuery} Content element which will be preloaded
     * @protected
     */
    getContent() {
        const $container = this.$container;

        if (this.options.content) {
            return $(this.options.content);
        } else {
            const $modal = $container.closest('.modal');

            if ($modal.length) {
                return $modal;
            } else {
                return $('.js-page-content-wrapper');
            }
        }
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        this.$content = $();
        this.destroyTimers();

        if (this.inview) {
            this.inview.destroy();
            this.inview = null;
        }
    }

    /**
     * Destroy timers
     *
     * @protected
     */
    destroyTimers() {
        if (this.preloadIntervalHandle) {
            clearInterval(this.preloadIntervalHandle);
            this.preloadIntervalHandle = null;
        }

        if (this.preloadTimerHandle) {
            clearTimeout(this.preloadTimerHandle);
            this.preloadTimerHandle = null;
        }

        if (this.completeTimerHandle) {
            clearTimeout(this.completeTimerHandle);
            this.completeTimerHandle = null;
        }
    }

    /**
     * Start preloading content
     */
    preload() {
        if (this.inview) {
            // Remove inview, not needed anymore
            this.inview.destroy();
            this.inview = null;
        }

        if (!this.isLoading) {
            this.isLoading = true;

            // Create new abort controller
            if (this.abortController) {
                this.abortController.abort();
            }
            this.abortController = new AbortController();
            this.progress.reset({ progress: 0 });

            const usePreloader = !document.location.hash.includes(DEBUG_SKIP_PRELOADER_HASH) && (!this.options.enableMq || responsive.matches(this.options.enableMq));

            if (usePreloader) {
                // Reset
                this.destroyTimers();

                this.handleStart();

                // Resource preloading
                const readyPromise = preload(this.$content, this.handleProgress.bind(this), { tag: this.options.tags, abortController: this.abortController });

                // Timer
                const delay = detect.isReducedMotion() ? 0 : this.options.minDelay;
                this.preloadState = { progress: 0, total: 0 };
                this.preloadTimerStart = Date.now();
                this.preloadIntervalHandle = setInterval(this.handleProgress.bind(this, null), 16);

                const timerPromise = new Promise((resolve) => {
                    this.preloadTimerHandle = setTimeout(resolve, delay);
                });

                // Resolve ready promise when all other are done
                Promise.all([timerPromise, readyPromise]).then(this.readyPromiseResolve);
            } else {
                this.readyPromiseResolve();
            }

            this.readyPromise.then(this.handleComplete.bind(this));
        }
    }

    /**
     * Returns progress data
     *
     * @param {object} data Progress data
     * @returns {number} Progress, a number 0 - 1
     */
    getProgressData(data) {
        if (!data) {
            data = this.preloadState;
        } else {
            this.preloadState = data;
        }

        const timerProgress = Math.max(0, Math.min(1, (Date.now() - this.preloadTimerStart) / (this.options.minDelay || 1)));
        const loadingProgress = data.total ? data.progress / data.total : 1;

        return {
            progress: data.progress,
            total: data.total,
            timer: timerProgress,
            percentage: (timerProgress + loadingProgress) / 2,
        };
    }

    /**
     * Handle resource preload progress event
     *
     * @protected
     */
    handleProgress(data) {
        const progressData = this.getProgressData(data);
        this.$container.trigger(EVENT_PROGRESS, progressData);

        this.progress.set({
            progress: progressData.percentage,
        });
    }

    /**
     * Update progress css variable
     *
     * @protected
     */
    updateProgress(data) {
        this.$container.get(0).style.setProperty('--progress', data.progress);
    }

    /**
     * Handle resource preload start
     *
     * @protected
     */
    handleStart() {}

    /**
     * Handle resource preload complete event
     *
     * @protected
     */
    handleComplete() {
        this.complete();

        // Preload rest of the content
        const tags = DEFAULT_TAGS.filter((tag) => !this.options.tags.includes(tag));
        preload(this.$content, null, { tag: tags });
    }

    /**
     * Complete preloading
     *
     * @protected
     */
    complete() {
        this.isLoading = false;
        this.abortController = null;
        this.$container.trigger(EVENT_COMPLETE);

        // Reset timers
        this.destroyTimers();

        // Animate out after small delay to make sure there is no jank
        // because of plugin initialization
        if (this.options.autoHide) {
            this.completeTimerHandle = setTimeout(this.hide.bind(this), 1000);
        }

        // Call reveal plugin
        const reveal = this.options.reveal;
        if (reveal && typeof $.fn.reveal === 'function') {
            const opts = typeof reveal === 'object' ? reveal : {};
            this.$content.reveal(opts);
        }

        // Reset promise
        this.readyPromiseResolve = null;
        this.readyPromise = new Promise((resolve) => (this.readyPromiseResolve = resolve));
    }

    /**
     * Show preloader
     */
    show() {
        const $container = this.$container;
        const animationNameIn = this.options.animationNameIn;

        if ($container.hasClass('is-hidden')) {
            if (animationNameIn) {
                this.handleStart();

                $container
                    .attr('aria-hidden', 'false')
                    .trigger(EVENT_SHOW)
                    .transition(animationNameIn, () => {
                        $container.trigger(EVENT_SHOWN);
                    });
            } else {
                $container.attr('aria-hidden', 'false').removeClass('is-hidden').trigger(EVENT_SHOW).trigger(EVENT_SHOWN);
            }
        }
    }

    /**
     * Hide preloader
     */
    hide() {
        const $container = this.$container;
        const animationNameOut = this.options.animationNameOut;

        if (!$container.hasClass('is-hidden')) {
            if (animationNameOut) {
                $container.trigger(EVENT_CLOSE).attr('aria-hidden', 'true').transition(animationNameOut, this.afterHide.bind(this));
            } else {
                $container.trigger(EVENT_CLOSE).attr('aria-hidden', 'true').addClass('is-hidden');

                this.afterHide();
            }
        }
    }

    /**
     * Handle hide animation completion
     *
     * @protected
     */
    afterHide() {
        this.$container.trigger(EVENT_CLOSED);

        // Reset UI
        this.preloadTimerStart = Date.now();
        this.progress.reset({ progress: 0 });
        this.handleProgress({ progress: 0, total: 1 });
    }

    /**
     * Returns promise which is resolved when preloading completes
     *
     * @returns {object} Promise
     */
    ready() {
        return this.readyPromise;
    }
}

$.fn.preloader = createPlugin(Preloader);
