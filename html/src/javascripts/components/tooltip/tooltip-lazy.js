import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import PromiseWithResolvers from 'util/promise-with-resolvers';

$.fn.tooltip = createPlugin(function ($container, options) {
    const actions = [];
    const ready = PromiseWithResolvers();

    // Import actual tooltip code lazily
    import('components/tooltip/tooltip').then(() => {
        $container.tooltip(options);

        // Ready method
        $container.tooltip('ready').then(ready.resolve, ready.reject);

        // Call methods
        actions.forEach((action) => {
            $container.tooltip(action[0], ...action[1]);
        });
    });

    // Save method name which were called last
    return {
        show() {
            actions.push(['show', arguments]);
        },
        hide() {
            actions.push(['hide', arguments]);
        },
        enable() {
            actions.push(['enable', arguments]);
        },
        disable() {
            actions.push(['disable', arguments]);
        },

        update() {
            // Ignore
        },

        /**
         * Returns a promise which is resolved when actual tooltip is loaded
         * and initialized on element
         *
         * @returns {Promise<boolean>}
         */
        ready() {
            return ready;
        },
    };
});
