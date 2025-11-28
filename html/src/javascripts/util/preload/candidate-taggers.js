import responsive from 'util/responsive';
import detect from 'util/detect';

/*
 * Functions which apply tags to candidates
 * Functions are run in order from first to last, stops when any
 * function returns candidate object
 */
export default [
    /**
     * Check if candidate can become visible in current viewport size
     *
     * @param {object} candidate Candidate object
     * @returns {object} Candidate object
     */
    function checkCanBecomeVisible (candidate) {
        const ignoreSelectors = [
            '.is-hidden--js',
            detect.hasHoverSupport() ? '.is-hidden--hover' : '.is-hidden--no-hover',
            responsive.matches('landscape') ? '.is-hidden--landscape' : '.is-hidden--portrait',
            responsive.matches('sm-up') ? '.is-hidden--sm-up' : '.is-hidden--xs',
            responsive.matches('md-up') ? '.is-hidden--md-up' : '.is-hidden--sm-down',
            responsive.matches('lg-up') ? '.is-hidden--lg-up' : '.is-hidden--md-down',
            responsive.matches('xl-up') ? '.is-hidden--xl-up' : '.is-hidden--lg-down',
            responsive.matches('xxl-up') ? '.is-hidden--xxl-up' : '.is-hidden--xl-down',
            responsive.matches('xxxl-up') ? '.is-hidden--xxxl-up' : '.is-hidden--xxl-down',
        ];

        if (candidate.$el.closest(ignoreSelectors.join(',')).length !== 0) {
            candidate.tag = 'non-matching-media';

            return candidate;
        }
    },

    /**
     * Check if candidate is in modal and tag it as such
     *
     * @param {object} candidate Candidate object
     * @param {object} $container Container element
     * @returns {object} Candidate object
     */
    function checkModal (candidate, $container) {
        const $containerModal = $container.closest('.modal');
        const $modal = candidate.$el.closest('.modal');

        if ($modal.length && (!$containerModal.length || !$modal.is($containerModal))) {
            candidate.tag = 'modal';
            return candidate;
        }
    },

    /**
     * Check if candidate is visible immediately, eg. not in tab / accordion
     *
     * @param {object} candidate Candidate object
     * @returns {object} Candidate object
     */
    function checkInvisible (candidate) {
        if (!candidate.$el.is(':visible')) {
            candidate.tag = 'invisible';
            return candidate;
        }
    },

    /**
     * Check if candiate is inside the intro viewport
     *
     * @param {object} candidate Candidate object
     * @returns {object} Candidate object
     */
    function checkIntro (candidate) {
        const box = candidate.$el.get(0).getBoundingClientRect();

        if (box.top < window.innerHeight * 2) {
            candidate.tag = 'intro';
            return candidate;
        }
    },

    /**
     * Set candidate tag to 'default' if none of the above tags matched
     *
     * @param {object} candidate Candidate object
     * @returns {object} Candidate object
     */
    function setDefault (candidate) {
        candidate.tag = 'default';
        return candidate;
    },
];
