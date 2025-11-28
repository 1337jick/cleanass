import $ from 'jquery';
import VideoEmbedInterface from 'components/video-player/interface';


function getVideoType (src) {
    const extension = src.match(/\.([a-z0-9]+)$/);

    if (extension) {
        return `video/${ extension[1] }`;
    }
}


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
     * Embed video
     *
     * @param {object} position Video size and position
     * @protected
     */
    embed () {
        const $container = this.$container;
        const $video = $container.find('video');
        const withNativeControls = this.options.nativeControls;
        const withMuted = this.options.muted;

        if (!$video.get(0)) {
            this.$video = $(`
                <video class="video-player__inner" width="${ this.options.width }" height="${ this.options.height }" playsinline ${ withNativeControls ? 'controls' : '' } ${ withMuted ? 'muted' : '' }>
                    <source src="${ this.options.id }" type="${ getVideoType(this.options.id) }" />
                </video>
            `);

            this.$video.appendTo($container);
        } else {
            this.$video = $container.find('.video-player__inner');
        }

        this.$video.on('play', this.handlePlay.bind(this));
        this.$video.on('pause', this.handlePause.bind(this));
    }

    handleProgress () {
        this.eventUpdate({
            percent: this.$video.get(0).currentTime / this.$video.get(0).duration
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
     * Mute / unmute video
     *
     * @param {boolean} muted Mute video
     */
    setMute (muted) {
        this.$video.get(0).muted = muted;
    }

    /**
     * Play video
     */
    play () {
        this.$video.get(0).play();
    }

    /**
     * Pause video
     */
    pause () {
        this.$video.get(0).pause();
    }

    /**
     * Stop video
     */
    stop () {
        this.$video.get(0).pause();
        this.$video.get(0).currentTime = 0;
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
        const video = this.$video.get(0);

        return new Promise((resolve) => {
            if (video.duration) {
                resolve(video.duration);
            } else {
                video.addEventListener('loadedmetadata', () => {
                    resolve(video.duration);
                }, { once: true });
            }
        });
    }

    /**
     * Set current video time
     *
     * @param {number} time Video time
     */
    setCurrentTime (time) {
        this.$video.get(0).currentTime = time;
    }

    /**
     * Returns video paused state as promise
     *
     * @returns {object} Promise
     */
    getPaused () {
        return Promise.resolve(this.$video.get(0).paused);
    }
}
