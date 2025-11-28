import $ from 'common/jquery';
import fade from './fade';

export default fade.extend({
    name: 'section-next',

    /**
     * Animate next content in
     *
     * @param {object} data Data
     * @returns {Promise} Promise
     */
    showNextContent(data) {
        return new Promise((resolve) => {
            const cssTransitionName = 'section-next';

            // Set next section styles to inactive
            $(data.next.container).find('.js-section-next').addClass(`animation animation--${cssTransitionName} animation--${cssTransitionName}--inactive`);

            // Fade between sections in case there are any differences
            $(data.next.container).transition('fade-in', () => {
                // Transition next section in
                $(data.next.container).find('.js-section-next').transition(cssTransitionName, resolve);
            });
        });
    },
});
