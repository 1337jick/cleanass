/* global YT */
import $ from 'jquery';
import VideoEmbedInterface from 'components/video-player/interface';
import namespace from 'util/namespace';


/**
 * Component for embeding Vimeo video with custom controls
 */
export default class VideoEmbedVimeo extends VideoEmbedInterface {

    /**
     * Destructor
     */
    destroy () {
        if (this.progressTimer) {
            clearInterval(this.progressTimer);
            this.progressTimer = null;
        }
    }

    /**
     * Initialize API
     */
    initAPI () {
        this.$container.append('<script fetchpriority="low" src="https://www.youtube.com/iframe_api" async defer></script>');
    }

    /**
     * Test if API is loaded
     *
     * @returns {boolean} True if API is loaded, otherwise false
     */
    testAPI () {
        return !!(window.YT && window.YT.Player);
    }

    /**
     * Embed video
     *
     * @param {object} position Video size and position
     * @protected
     */
    embed (position) {
        const $container = this.$container;
        const $iframe = $container.find('iframe');
        const id = namespace();

        if (!$iframe.get(0)) {
            this.$video = $(`<div class="video-player__inner" id="${ id }"></div>`).appendTo($container);
        } else {
            this.$video = $container.find('.video-player__inner');
        }

        this.player = window.player = new YT.Player($iframe.get(0) || id, {
            'height': position.width,
            'width': position.height,
            'videoId': this.options.id,
            'playerVars': {
                'controls': this.options.controls ? 0 : 1,
                'playsinline': 1,

                // Following parameters don't work
                'rel': 0,
                'showinfo': 0,
                'fs': 0,
            },
            'events': {
                'onStateChange': this.onPlayerStateChange.bind(this),
            },
        });

        if (this.shouldPlay) {
            this.shouldPlay = false;
            this.play();
        }
    }


    handleProgress () {
        this.eventUpdate({
            percent: this.player.getCurrentTime() / this.player.getDuration()
        });
    }

    handlePlay () {
        this.progressTimer = setInterval(this.handleProgress.bind(this, 250));
        this.eventPlay();
    }
    handlePause () {
        clearInterval(this.progressTimer);
        this.progressTimer = null;
        this.eventPause();
    }

    /**
     * Handle player state change
     *
     * @param {object} event Event
     * @protected
     */
    onPlayerStateChange (event) {
        if (event.data === YT.PlayerState.PLAYING) { // PLaying
            this.handlePlay();
        } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED || event.data === YT.PlayerState.CUED) { // Paused
            this.handlePause();
        }
    }

    /**
     * Mute / unmute video
     *
     * @param {boolean} muted Mute video
     */
    setMute (muted) {
        if (muted) {
            this.player.muted();
        } else {
            this.player.unmuted();
        }
    }

    /**
     * Play video
     */
    play () {
        if (this.player && this.player.playVideo) {
            this.player.playVideo();
        } else {
            this.shouldPlay = true;
        }
    }

    /**
     * Pause video
     */
    pause () {
        if (this.player && this.player.pauseVideo) {
            this.player.pauseVideo();
        }
    }

    /**
     * Stop video
     */
    stop () {
        if (this.player && this.player.pauseVideo) {
            this.player.pauseVideo();
        }
        if (this.player && this.player.seekTo) {
            this.player.seekTo(0);
        }
    }

    /**
     * Set video position and size
     *
     * @param {object} position Position and size
     */
    setPosition (position) {
        this.$video.css({
            'width': position.width ? position.width + 'px' : '',
            'height': position.width ? '100%' : '',
            // 'height': position.height ? position.height + 'px' : '',
            'left': position.x ? ~~position.x + 'px' : '',
            'top': position.y ? ~~position.y + 'px' : '',
        });
    }

    /**
     * Returns video duration as promise
     *
     * @returns {object} Promise
     */
    getDuration () {
        return Promise.resolve(this.player && this.player.getDuration ? this.player.getDuration() : 0);
    }

    /**
     * Set current video time
     *
     * @param {number} time Video time
     */
    setCurrentTime (time) {
        if (this.player && this.player.seekTo) {
            this.player.seekTo(time);
        }
    }

    /**
     * Returns video paused state as promise
     *
     * @returns {object} Promise
     */
    getPaused () {
        const state = this.player.getPlayerState();
        return Promise.resolve(state === YT.PlayerState.PAUSED || state === YT.PlayerState.ENDED || state === YT.PlayerState.CUED);
    }
}
