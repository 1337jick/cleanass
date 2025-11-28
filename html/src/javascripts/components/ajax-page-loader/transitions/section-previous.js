import $ from 'common/jquery';
import fade from './fade';

export default fade.extend({
    name: 'section-previous',

    /**
     * Animate next content in
     *
     * @param {object} data Data
     * @returns {Promise} Promise
     */
    showNextContent(data) {
        return new Promise((resolve) => {
            const cssTransitionName = 'section-previous';

            // Set next section styles to inactive
            $(data.next.container).find('.js-section-previous').addClass(`animation animation--${cssTransitionName} animation--${cssTransitionName}--inactive`);

            // Fade between sections in case there are any differences
            $(data.next.container).transition('fade-in', () => {
                // Transition next section in
                $(data.next.container).find('.js-section-previous').transition(cssTransitionName, resolve);
            });
        });
    },

    /**
     * Reset scroll to the end of the page
     */
    afterUpdateScrollable(data) {
        fade.afterUpdateScrollable.call(this, data);

        this.bodyScrollPosition = $(data.next.container).height() - window.innerHeight;

        setTimeout(() => {
            $(window).scrollTo($(data.next.container).height() - window.innerHeight * 2);
        }, 60);
    },
});
