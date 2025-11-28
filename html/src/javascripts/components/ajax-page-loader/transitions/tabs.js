import fade from './fade';

/*
 * Tabs animation which uses "fade" to transition between pages
 * but preserves scroll position
 */
export default fade.extend({
    name: 'tabs',

    // Configuration
    config: {
        // Preserve scroll between pages
        preserveScroll: true,
    },
});
