import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import PromiseWithResolvers from 'util/promise-with-resolvers';

$.fn.popover = createPlugin(function ($container, options) {
    const actions = [];
    const ready = PromiseWithResolvers();

    // Import actual popover code lazily
    // We intentionally use "popover-lazy" chunk name so that popover and popover are combined into one chunk
    import('components/popover/popover').then(() => {
        $container.popover(options);

        // Ready method
        $container.popover('ready').then(ready.resolve, ready.reject);

        // Call methods
        actions.forEach((action) => {
            $container.popover(action[0], ...action[1]);
        });
    });

    // Save method name which was called last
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
         * Returns a promise which is resolved when actual popover is loaded
         * and initialized on element
         *
         * @returns {Promise<boolean>}
         */
        ready() {
            return ready;
        },
    };
});
