/* global Kinescope */
import $ from 'jquery';
import VideoEmbedInterface from 'components/video-player/interface';
import namespace from 'util/namespace';


/**
 * Component for embeding Kinescope video with custom controls
 */
export default class VideoEmbedKinescope extends VideoEmbedInterface {

    /**
     * Initialize API
     */
    initAPI () {
        this.waitingDocumentInteraction = false;
        this.$container.append('<script fetchpriority="low" src="https://player.kinescope.io/latest/iframe.player.js" async defer></script>');
    }

    /**
     * Test if API is loaded
     *
     * @returns {boolean} True if API is loaded, otherwise false
     */
    testAPI () {
        return !!(window.Kinescope && window.Kinescope.IframePlayer);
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
            this.$video = $(`<div class="video-player__inner"><div id="${ id }"></div></div>`).appendTo($container);
        } else {
            this.$video = $container.find('.video-player__inner');
        }

        this.removeObsolete();

        Kinescope.IframePlayer.create(id, {
            url: 'https://kinescope.io/embed/' + this.options.id,
            size: {
                width: this.options.width,
                height: this.options.height
            },
            behaviour: {
                preload: 'metadata',
                autoPlay: this.options.autoplay,
                loop: false,
                muted: this.options.muted
            },
            ui: {
                controls: this.options.nativeControls ? true : false,
            }
        })
        .then((player) => {
            this.$video.find('iframe').css({
                '--ratio': this.options.width / this.options.height,
            });
            player
                .once(player.Events.Ready, () => {
                    this.player = player;
                    this.setCurrentTime(0);
                    this.player.on('error', this.handlePlayError.bind(this));
                    this.player.on('play', this.eventPlay.bind(this));
                    this.player.on('pause', this.eventPause.bind(this));
                    this.player.on('ended', this.eventStop.bind(this));
                    this.player.on('timeupdate', (event) => {
                        this.eventUpdate({
                            percent: event.data.currentTime / event.data.duration
                        });
                    });
                });
        });

        if (this.shouldPlay) {
            this.shouldPlay = false;
            this.play();
        }
    }

    /**
     * Remove obsolete players in window space
     *
     */
    removeObsolete() {
        Kinescope.IframePlayer.getAll().forEach((player) => {
            if (!player.iframe || !player.iframe.contentWindow) {
                player.destroy();
            }
        });
    }

    /**
     * Mute / unmute video
     *
     * @param {boolean} muted Mute video
     */
    setMute (muted) {
        if (this.player) {
            this.player.setVolume(muted ? 0 : 1);
        }
    }

    /**
     * Play video
     */
    play () {
        this.shouldPlay = true;

        this.playerReady(() => {
            this.player.play();
        });
    }

    /**
     * Pause video
     */
    pause () {
        this.shouldPlay = false;

        this.playerReady(() => {
            this.player.pause();
        });
    }

    /**
     * Stop video
     */
    stop () {
        this.shouldPlay = false;

        if (this.player) {
            this.player.pause();
            this.player.seekTo(0);
        }
    }

    /**
     * Calls callback function when player is loaded and ready to be used
     *
     * @param {function} fn Callback function
     * @protected
     */
    playerReady (fn) {
        const check = () => {
            if (this.player) {
                fn();
            } else {
                setTimeout(check, 60);
            }
        };

        check();
    }

    /**
     * Returns video duration as promise
     *
     * @returns {object} Promise
     */
    getDuration () {
        return new Promise((resolve) => {
            this.playerReady(() => {
                this.player.getDuration().then((duration) => {
                    resolve(duration);
                });
            });
        });
    }

    /**
     * Set current video time
     *
     * @param {number} time Video time
     */
    setCurrentTime (time) {
        this.player.seekTo(time);
    }

    /**
     * Returns video paused state as promise
     *
     * @returns {object} Promise
     */
    getPaused () {
        return this.player.isPaused();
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
