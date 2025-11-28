import $ from 'jquery';
import createPlugin from 'jquery-plugin-generator';

import responsive from 'util/responsive';
import namespace from 'util/namespace';
import detect from 'util/detect';

import debounce from 'lodash/debounce';

import VideoEmbedVimeo from 'components/video-player/types/vimeo';
import VideoEmbedKinescope from 'components/video-player/types/kinescope';
import VideoEmbedYoutube from 'components/video-player/types/youtube';
import VideoEmbedNative from 'components/video-player/types/native';

const TYPE_VIMEO = 'vimeo';
const TYPE_KINESCOPE = 'kinescope';
const TYPE_YOUTUBE = 'youtube';
const TYPE_NATIVE = '';

/**
 * Component is designed to insert video with custom controls into a website
 */
export default class VideoPlayer {

    static get Defaults () {
        return {
            'id': null,
            'type': TYPE_NATIVE,
            'controls': true,
            'nativeControls': false,
            'autoplay': false,
            'muted': false,
            'width': 1920,
            'height': 1080,

            // Breakpoint specific configuration, same as 'responsive' but instead of specific
            // resolutions in pixels keys are breakpoint names, eg. {'lg-up': {...}, 'xs-up': {...}}
            // or 'touch' or 'hover', eg. {'touch': {...}, 'hover': {...}}
            'breakpoints': null,
        };
    }

    constructor ($container, opts) {
        this.options     = $.extend(true, {}, this.constructor.Defaults, opts);
        this.$container  = $container;
        this.ns          = namespace();

        this.$start       = $container.find('.js-video-player-start');
        this.$play       = $container.find('.js-video-player-play');
        this.$pause      = $container.find('.js-video-player-pause');
        this.$mute       = $container.find('.js-video-player-mute');
        this.$panel      = $container.find('.js-video-player-panel');
        this.$time      = $container.find('.js-video-player-time');
        this.$fullscreen  = $container.find('.js-video-player-fullscreen');
        this.$duration  = $container.find('.js-video-player-duration');
        this.$modalClose  = $container.closest('.modal').find('.js-modal-close');
        this.cover  = $container.hasClass('video-player--cover');
        this.modal  = $container.closest('.modal').length && $container.closest('.modal').modal('instance');
        this.progressDragging = false;
        this.isHiddenPanel = true;
        this.timerPanel  = null;

        this.handleResize = debounce(this.handleResize.bind(this), 60);

        this.resolveOptions();
        this.isMuted = this.options.muted;

        this.initializeAPI();

        // Render when ready, we don't wait for elements to becomes
        // visible to render video because in that case it's not
        // possible to autoplay it
        this.apiReady(this.embed.bind(this));

        $container.on('destroyed', this.destroy.bind(this));
        $container.on('mousemove', this.showPanel.bind(this));

        if (!this.$modalClose.length) {
            $container.on('mouseleave', this.hidePanel.bind(this));
        }
    }

    /**
     * Apply to options object 'breakpoints'
     *
     * @returns {object} Options
     * @protected
     */
    resolveOptions () {
        const originalOptions = this.originalOptions || (this.originalOptions = this.options);
        const breakpoints = originalOptions.breakpoints;
        const options = this.options = $.extend({}, originalOptions);

        for (let query in breakpoints) {
            if (query === 'touch') {
                if (!detect.hasHoverSupport()) {
                    $.extend(options, breakpoints[query]);
                }
            } else if (query === 'hover') {
                if (detect.hasHoverSupport()) {
                    $.extend(options, breakpoints[query]);
                }
            } else if (responsive.matches(`${ query }-up`)) {
                $.extend(options, breakpoints[query]);
            }
        }

        this.$play.toggleClass('is-hidden', !options.controls);
        this.$pause.toggleClass('is-hidden', !options.controls);
        this.$mute.toggleClass('is-hidden', !options.controls);
        this.$fullscreen.toggleClass('is-hidden', !options.controls);
        this.$panel.toggleClass('is-hidden', !options.controls || !!options.nativeControls);
        this.$container.toggleClass('video-player--controls', !!options.controls && !options.nativeControls);
        this.$container.toggleClass('video-player--native-controls', !!options.nativeControls);
        this.$container.toggleClass('video-player--muted', !!options.muted);
    }

    /**
     * Remove events
     *
     * @protected
     */
    destroy () {
        if (this.$events) {
            this.$events.off(`.${ this.ns }`);
            this.$events = null;
        }

        if (this.api) {
            this.api.destroy();
            this.api = null;
        }
        clearTimeout(this.timerPanel);
    }

    /**
     * Selecting an interface and initializing it
     *
     * @protected
     */
    initializeAPI () {
        if (this.options.type === TYPE_VIMEO) {
            this.api = new VideoEmbedVimeo(this);
        } else if (this.options.type === TYPE_KINESCOPE) {
            this.api = new VideoEmbedKinescope(this);
        } else if (this.options.type === TYPE_YOUTUBE) {
            this.api = new VideoEmbedYoutube(this);
        } else if (this.options.type === TYPE_NATIVE) {
            this.api = new VideoEmbedNative(this);
        }

        this.$container.inview({
            destroyOnEnter: true,
            enter: () => {
                if (!this.api.testAPI()) {
                    this.api.initAPI();
                }
            }
        });
    }

    /**
     * Calls callback function when Vimeo library is loaded and ready to be used
     *
     * @param {function} fn Callback function
     * @protected
     */
    apiReady (fn) {
        const check = () => {
            if (this.api) {
                if (this.api.testAPI()) {
                    fn();
                } else {
                    setTimeout(check, 60);
                }
            }
        };

        check();
    }

    /**
     * Embed video
     *
     * @protected
     */
    embed () {
        this.api.embed();

        this.setFrameProperties();
        this.$mute.on('click', this.toggleMute.bind(this));
        this.$play.on('click', this.playVideo.bind(this));
        this.$start.on('click', this.playVideo.bind(this));
        this.$pause.on('click', this.pauseVideo.bind(this));
        this.$fullscreen.on('click', this.toggleFullscreen.bind(this));
        this.api.getDuration().then(this.setDuration.bind(this));

        // Add resize events
        const $carousel = this.$container.closest('.carousel');
        const $modal = this.$container.closest('.modal');
        const $window = $(window);

        if (this.options.controls) {
            this.createProgressBar();
        }

        if (this.modal) {
            this.stopVideo();

            if (this.options.autoplay) {
                $modal.on('open.modal', this.playVideo.bind(this));

                // If modal is already open, then start playing immediatelly
                if ($modal.modal('instance').visible) {
                    this.playVideo();
                }
            }
        } else if (this.options.autoplay) {
            this.playVideo();
        }

        if (!this.isMuted) {
            // Video is muted by default for some reason
            this.api.setMute(false);
        }

        $carousel.on('change.carousel', this.stopVideo.bind(this));
        $window.on(`resize.${ this.ns }`, this.handleResize);
        $modal.on('closed.modal', this.stopVideo.bind(this));

        this.$events = $carousel.add($(window)).add($modal);
    }

    /**
     * Mute/unmute handler
     *
     * @protected
     */
    toggleMute () {
        if (this.isMuted) {
            this.$container.removeClass('video-player--muted');
            this.api.setMute(false);
            this.isMuted = false;
        } else {
            this.$container.addClass('video-player--muted');
            this.api.setMute(true);
            this.isMuted = true;
        }
    }

    /**
     * Mute video handler
     *
     * @protected
     */
    handleMute (event) {
        this.$container.toggleClass('video-player--muted', event.volume === 0);
    }

    /**
     * Setting and exiting full screen mode
     *
     * @protected
     */
    toggleFullscreen () {
        if (!document.fullscreenElement) {
            this.$container.get(0).requestFullscreen();
        } else if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }

    /**
     * Play video
     */
    playVideo () {
        this.api.play();
    }

    /**
     * Pause video
     */
    pauseVideo () {
        this.api.pause();
    }

    /**
     * Stop video
     */
    stopVideo () {
        this.api.stop();
        this.handleStop();
    }

    /**
     * Setting the width and height of the frame
     * Needed to get the cover effect for vimeo
     *
     * @protected
     */
    setFrameProperties () {
        this.$container.css({
            '--iframe-width': Math.ceil(this.$container.outerWidth()) + 10,
            '--iframe-height': Math.ceil(this.$container.outerHeight()) + 10
        });
    }

    /**
     * Resize handler
     *
     * @protected
     */
    handleResize () {
        this.setFrameProperties();
    }

    /**
     * Video play Handler
     *
     * @protected
     */
    handlePlay () {
        this.$container.addClass('video-player--playing');
        this.$container.addClass('video-player--started');
        $('html').addClass('video-playing');
    }

    /**
     * Video pause Handler
     *
     * @protected
     */
    handlePause () {
        this.$container.removeClass('video-player--playing');
        $('html').removeClass('video-playing');
    }

    /**
     * Video stop Handler
     *
     * @protected
     */
    handleStop () {
        this.$container.removeClass('video-player--playing video-player--started');
        $('html').removeClass('video-playing');
    }

    /**
     * Setting video duration
     *
     * @protected
     */
    setDuration (duration) {
        var secs = Math.round(duration % 60);
        var mins = Math.round(((duration - secs) / 60) % 60);
        var hrs = Math.round((((duration - secs) / 60) - mins) / 60);

        this.$duration.text(hrs + ':' + mins + ':' + secs);
        this.$duration.text(`${hrs > 0 ? hrs.toString().padStart(2, '0') + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    }

    /**
     * Create progress bar UI
     *
     * @protected
     */
    createProgressBar () {
        const $container = this.$container;

        const $progress = $(`
            <div class="video-player-progress__bar">
                <div class="video-player-progress__bar__hover" data-keen-slider-pe>
                </div>
                <div class="video-player-progress__bar__inner">
                </div>
            </div>
        `);


        const $timer = $('<div class="leading-trim">00:00</div>');

        $container.find('.js-video-player-progress-bar-place').append($progress);
        $container.find('.js-video-player-timer-place').append($timer);

        this.$progress = $progress;
        this.$progressInner = $progress.find('.video-player-progress__bar__inner');
        this.$progressText = $timer;
        this.$progressHover = $container.find('.video-player-progress__bar__hover');

        this.$timerPlace = this.$container.find('.js-video-player-timer-place');
        this.$videoCircle = this.$container.find('.js-video-player-circle');


        this.updateProgressBar();

        $progress.on('mousedown touchstart', this.handleProgressClickStart.bind(this));
        $progress.on('mousemove', this.handleMouseOver.bind(this));
    }

    /**
     * On time change update progress bar
     *
     * @protected
     */
    handleCurrentTimeChange (event) {
        if (!this.progressDragging) {
            this.updateProgressBar(event.percent);
        }
    }

    /**
     * Update progress bar position
     *
     * @param {number} progress Progress bar position [0-1]
     * @protected
     */
    updateProgressBar (progress) {
        const $progress = this.$progressInner;
        const $text = this.$progressText;

        if ($progress && $progress.length) {
            $progress.css('left', `${ (1 - progress) * -100 }%`);

            this.$timerPlace.css('left', `${ (progress) * 100 }%`);
            this.$videoCircle.css('left', `${ (progress) * 100 }%`);

            if (this.api) {
                this.api.getDuration().then((duration) => {
                    const time = duration * progress;
                    const currentMinutes = ~~(time / 60);
                    const currentSeconds = ~~(time % 60);
                    const durationMinutes = ~~(duration / 60);
                    const durationSeconds = ~~(duration % 60);
                    const currentMinutesAdapted = `${currentMinutes < 10 ? '0' : '' }${ currentMinutes}`;
                    const currentSecondsAdapted = `${currentSeconds < 10 ? '0' : '' }${ currentSeconds}`;

                    $text.html(`${ currentMinutesAdapted }:${ currentSecondsAdapted }`);

                    if (currentMinutes == durationMinutes && currentSeconds == durationSeconds) {
                        this.pauseVideo();
                        this.api.setCurrentTime(0);
                    }
                });
            }
        }
    }

    /**
     * On progress bar mouse down start tracking mouse movement
     *
     * @param {object} event Event
     * @protected
     */
    handleProgressClickStart (event) {
        const eventNameMove = event.type === 'mousedown' ? 'mousemove' : 'touchmove';
        const eventNameEnd = event.type === 'mousedown' ? 'mouseup' : 'touchend';

        event.preventDefault();

        $(document).on(`${ eventNameMove }.${ this.ns }`, this.handleProgressClick.bind(this));
        $(document).on(`${ eventNameEnd }.${ this.ns }`, this.handleProgressClickStop.bind(this));

        this.$progress.addClass('video-player__progress-bar--disable-animation');
        this.$container.addClass('video-player--dragging');
        this.progressDragging = true;

        this.handleProgressClick(event);
    }

    /**
     * On progress bar mouse up, end tracking mouse movement
     *
     * @protected
     */
    handleProgressClickStop () {
        $(document).off(`.${ this.ns }`);

        this.progressDragging = false;
        this.$container.removeClass('video-player--dragging');

        setTimeout(() => {
            this.$progress.removeClass('video-player__progress-bar--disable-animation');
        }, 60);
    }

    /**
     * Rewind video by clicking on the progress bar
     *
     * @param {object} event Event
     * @protected
     */
    handleProgressClick (event) {
        const inputX = (event.type === 'mousemove' || event.type === 'mousedown' ? event.clientX : event.originalEvent.touches[0].clientX);
        const $progress = this.$progress;
        const offset = $progress.get(0).getBoundingClientRect();
        const percentage = Math.min(1, Math.max(0, (inputX - offset.left) / offset.width));

        this.updateProgressBar(percentage);

        this.api.getDuration().then((duration) => {
            this.api.setCurrentTime(duration * percentage);
        });
    }

    /**
     * Show the control panel and the cross of the modal window
     *
     * @protected
     */
    showPanel() {
        if (this.isHiddenPanel) {
            this.$container.removeClass('video-player--panel-hidden');
            if (this.$modalClose.length) {
                this.$modalClose.transitionstop(($modalClose) => {
                    $modalClose.transition('fade-in fast');
                });
            }
            this.isHiddenPanel = false;
        }

        clearTimeout(this.timerPanel);
        this.timerPanel = setTimeout(
            this.hidePanel.bind(this),
            3000
        );
    }


    /**
     * Hide the control panel and the cross of the modal window
     *
     * @protected
     */
    hidePanel() {
        if (!this.isHiddenPanel) {
            if (this.$container.hasClass('video-player--playing')) {
                this.$container.addClass('video-player--panel-hidden');
                if (this.$modalClose.length) {
                    this.$modalClose.transitionstop(($modalClose) => {
                        $modalClose.transition('fade-out fast');
                    });
                }
            }
            this.isHiddenPanel = true;
        }
    }

    /**
     * Setting the mouse position for the progress bar
     *
     * @param {object} event Event
     * @protected
     */
    handleMouseOver(event) {
        this.$progressHover.css('--mouseX', `${ event.offsetX }px`);
    }
}

$.fn.videoPlayer = createPlugin(VideoPlayer, {
    'api': ['playVideo', 'pauseVideo', 'stopVideo', 'destroy']
});
