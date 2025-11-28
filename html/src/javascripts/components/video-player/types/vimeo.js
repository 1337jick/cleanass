/* global Vimeo */
import $ from 'jquery';
import VideoEmbedInterface from 'components/video-player/interface';
import namespace from 'util/namespace';


/**
 * Component for embeding Vimeo video with custom controls
 */
export default class VideoEmbedVimeo extends VideoEmbedInterface {

    /**
     * Initialize API
     */
    initAPI () {
        this.waitingDocumentInteraction = false;
        this.$container.append('<script fetchpriority="low" src="https://player.vimeo.com/api/player.js" async defer></script>');
    }

    /**
     * Test if API is loaded
     *
     * @returns {boolean} True if API is loaded, otherwise false
     */
    testAPI () {
        return !!(window.Vimeo && window.Vimeo.Player);
    }

    /**
     * Embed video
     *
     * @param {object} position Video size and position
     * @protected
     */
    embed () {
        const $container = this.$container;
        const $iframe = $container.find('iframe');
        const id = namespace();

        if (!$iframe.get(0)) {
            this.$video = $(`<div class="video-player__inner" id="${ id }"></div>`).appendTo($container);
        } else {
            this.$video = $container.find('.video-player__inner');
        }

        const withAutoplay = this.options.autoplay;
        const withVimeoControls = this.options.nativeControls;
        const withMuted = this.options.muted;

        this.player = new Vimeo.Player($iframe.get(0) || id, {
            'id': this.options.id,
            'byline': false,
            'portrait': false,
            'title': false,
            'loop': false,
            'controls': withVimeoControls ? true : false,
            'autoplay': withAutoplay,
            'muted': withMuted,
        });

        // Set "ratio" variable when iframe is available
        this.player.ready().then(() => {
            this.$video.find('iframe').css({
                '--ratio': this.options.width / this.options.height,
            });
        });

        this.player.on('error', this.handlePlayError.bind(this));
        this.player.on('play', this.eventPlay.bind(this));
        this.player.on('pause', this.eventPause.bind(this));
        this.player.on('timeupdate', (event) => {
            this.eventUpdate({
                percent: event.percent
            });
        });

        if (this.shouldPlay) {
            this.shouldPlay = false;
            this.play();
        }
    }

    /**
     * Mute / unmute video
     *
     * @param {boolean} muted Mute video
     */
    setMute (muted) {
        this.player.setVolume(muted ? 0 : 1);
    }

    /**
     * Play video
     */
    play () {
        this.shouldPlay = true;

        if (this.player) {
            this.player.play();
        }
    }

    /**
     * Pause video
     */
    pause () {
        this.shouldPlay = false;

        if (this.player) {
            this.player.pause();
        }
    }

    /**
     * Stop video
     */
    stop () {
        this.shouldPlay = false;

        if (this.player) {
            this.player.pause();
            this.player.setCurrentTime(0);
        }
    }

    /**
     * Returns video duration as promise
     *
     * @returns {object} Promise
     */
    getDuration () {
        return this.player.getDuration();
    }

    /**
     * Set current video time
     *
     * @param {number} time Video time
     */
    setCurrentTime (time) {
        this.player.setCurrentTime(time);
    }

    /**
     * Returns video paused state as promise
     *
     * @returns {object} Promise
     */
    getPaused () {
        return this.player.getPaused();
    }

    /**
     * Chrome: If user hasn't interacted with the document, then autoplay won't work
     *
     * @param {object} error Error
     * @protected
     */
    handlePlayError (error) {
        if (error.name === 'NotAllowedError') {
            if (this.shouldPlay && !this.waitingDocumentInteraction) {
                this.waitingDocumentInteraction = true;

                // Wait till user interacts with document
                const ns = this.ui.ns;
                $(document).one(`touchstart.${ ns } mousedown.${ ns }`, () => {
                    this.waitingDocumentInteraction = false;
                    this.play();
                });
            }
        }
    }

    /**
     * Destructor
     */
    destroy () {
        $(document).off(`touchstart.${ this.ui.ns } mousedown.${ this.ui.ns }`);
    }
}
