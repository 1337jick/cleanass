import $ from 'common/jquery';
import { loadVideo } from 'components/video-auto-play';

/*
 * Functions which load candidates by `type`
 */
export default {
    /**
     * Load native video, but only enough data for video to start playing
     *
     * @param {object} candidate Candidate object
     * @param {function} completeCallback Callback which is called when candidate is loaded
     */
    video: function (candidate, completeCallback) {
        // Preload video elements above the fold
        loadVideo(candidate.$el);

        if (candidate.$el.get(0).readyState === HTMLMediaElement.HAVE_ENOUGH_DATA) {
            // Already loaded, ignore it
            completeCallback(candidate.$el);
        } else {
            candidate.$el.on('canplay error', (event) => {
                completeCallback($(event.target));
            });
        }
    },

    /**
     * Load lazy loaded image
     *
     * @param {object} candidate Candidate object
     * @param {function} completeCallback Callback which is called when candidate is loaded
     */
    lazy: function (candidate, completeCallback) {
        candidate.$el.lazy('show', completeCallback.bind(this, candidate.$el));
    },

    /**
     * Load native image
     *
     * @param {object} candidate Candidate object
     * @param {function} completeCallback Callback which is called when candidate is loaded
     */
    native: function (candidate, completeCallback) {
        // Preload all images without 'lazy' plugin
        if (candidate.$el.get(0).complete) {
            // Already loaded, ignore it
            completeCallback(candidate.$el);
        } else {
            candidate.$el.on('load error', (event) => {
                completeCallback($(event.target));
            });
        }
    },

    /**
     * Fetch unknown resource to force it into the browser cache
     *
     * @param {object} candidate Candidate object
     * @param {function} completeCallback Callback which is called when candidate is loaded
     */
    other: function (candidate, completeCallback) {
        fetch(candidate.preload)
            .then(completeCallback.bind(this, candidate.$el));
    }
};
