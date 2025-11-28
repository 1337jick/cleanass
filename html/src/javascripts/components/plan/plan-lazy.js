import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import PromiseWithResolvers from 'util/promise-with-resolvers';
import InView from 'util/jquery/inview';

/**
 * Trigger callback when element becoms visible
 *
 * @param {JQuery} $container Element
 * @param {function} callback Callback function
 * @protected
 */
function onInView ($container, callback) {
    let $section = $container.closest('.section, section');

    if (!$section.length) {
        $section = $container;
    }

    const rects = $section.get(0).getClientRects();

    if (rects.length && rects[0].top <= window.innerHeight) {
        callback();
    } else {
        new InView($section, {
            enter: callback,
            destroyOnEnter: true,
        });
    }
}

$.fn.plan = createPlugin(function ($container, options) {
    const ready = PromiseWithResolvers();

    onInView($container, () => {
        // Import actual plan code lazily
        import('components/plan/plan').then(() => {
            $container.plan(options);

            // Ready method
            $container.plan('ready').then(ready.resolve, ready.reject);
        });
    });

    return {
        /**
         * Returns a promise which is resolved when actual plan is loaded
         * and initialized on element
         *
         * @returns {Promise<JQuery>}
         */
        ready() {
            return ready;
        },
    };
});

$.fn.planSync = createPlugin(function ($container, options) {
    const ready = PromiseWithResolvers();

    onInView($container, () => {
        // Import actual plan code lazily
        import('components/plan/plan').then(() => {
            // Make sure it's called after .plan() plugin
            requestAnimationFrame(() => {
                $container.planSync(options);

                // Ready method
                $container.planSync('ready').then(ready.resolve, ready.reject);
            });
        });
    });

    return {
        /**
         * Returns a promise which is resolved when actual planSync is loaded
         * and initialized on element
         *
         * @returns {Promise<JQuery>}
         */
        ready() {
            return ready;
        },
    };
});

$.fn.planFilters = createPlugin(function ($container, options) {
    const ready = PromiseWithResolvers();

    onInView($container, () => {
        // Import actual plan code lazily
        import('components/plan/plan').then(() => {
            // Make sure it's called after .plan() plugin
            requestAnimationFrame(() => {
                $container.planFilters(options);

                // Ready method
                $container.planFilters('ready').then(ready.resolve, ready.reject);
            });
        });
    });

    return {
        /**
         * Returns a promise which is resolved when actual planFilters is loaded
         * and initialized on element
         *
         * @returns {Promise<JQuery>}
         */
        ready() {
            return ready;
        },
    };
});
