export default class VideoEmbedInterface {
    constructor (ui) {
        this.ui = ui;
        this.$container = ui.$container;
        this.options = ui.options;
    }

    /**
     * Destructor
     */
    destroy () {
    }

    /**
     * Initialize API
     */
    initAPI () {
    }

    /**
     * Test if API is loaded
     *
     * @returns {boolean} True if API is loaded, otherwise false
     */
    testAPI () {
        return true;
    }

    /**
     * Mute / unmute video
     *
     * @param {boolean} muted Mute video
     */
    setMute (muted) { // eslint-disable-line
    }

    /**
     * Play video
     */
    play () {
    }

    /**
     * Pause video
     */
    pause () {
    }

    /**
     * Set video position and size
     *
     * @param {object} position Position and size
     */
    setPosition (position) { // eslint-disable-line
    }

    /**
     * Returns video duration as promise
     *
     * @returns {object} Promise
     */
    getDuration () {
        return Promise.resolve(0);
    }

    /**
     * Set current video time
     *
     * @param {number} time Video time
     */
    setCurrentTime (time) { // eslint-disable-line
    }

    /**
     * Returns video paused state as promise
     *
     * @returns {object} Promise
     */
    getPaused () {
        return Promise.resolve(true);
    }

    /**
     * Play event
     *
     * @protected
     */
    eventPlay () {
        this.ui.handlePlay();
    }

    /**
     * Pause event
     *
     * @protected
     */
    eventPause () {
        this.ui.handlePause();
    }

    /**
     * Update event
     *
     * @protected
     */
    eventUpdate (data) {
        this.ui.handleCurrentTimeChange(data);
    }

    /**
     * Stop event
     *
     * @protected
     */
    eventStop () {
        this.ui.stopVideo();
    }
}
