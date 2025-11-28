const LAZY_SELECTOR = 'iframe[data-plugin*="lazy"], img[data-plugin*="lazy"], picture[data-plugin*="lazy"]';

/*
 * Functions which search for candidates
 */
export default [
    /**
     * Returns all image, picture and iframe elements which has 'lazy' jQuery plugin
     *
     * @param {object} $container Container element
     * @returns {object} Elements with lazy plugin
     */
    function getElementsWithLazyPlugin($container) {
        return $container
            .find(LAZY_SELECTOR)
            .addBack(LAZY_SELECTOR)
            .filter((_index, element) => {
                return $.app.getPlugins(element, $.app.settings).indexOf('lazy') !== -1;
            }).toArray().map((element) => {
                return element = {
                    $el: $(element),
                    type: 'lazy',
                    fetchpriority: $(element).attr('fetchpriority') || 'medium',
                    tag: null
                };
            });
    },

    /**
     * Returns all image, picture and iframe elements which doesn't have 'lazy' jQuery plugin
     *
     * @param {object} $container Container element
     * @returns {object} Elements with lazy plugin
     */
    function getElementsWithoutLazyPlugin($container) {
        return $container.find('img').not('[data-plugin*="lazy"]').not('picture[data-plugin*="lazy"] img').toArray().map((element) => {
            return element = {
                $el: $(element),
                type: 'native',
                fetchpriority: $(element).attr('fetchpriority') || 'medium',
                tag: null
            };
        });
    },

    /**
     * Returns visible video elements which are above the fold
     * Ignores videos which are already loaded
     *
     * @param {object} $container Container element
     * @returns {object} Video elements
     */
    function getVideoElements($container) {
        return $container.find('video').filter((_, element) => {
            const box = element.getBoundingClientRect();
            return box && box.height;
        }).toArray().map((element) => {
            return element = {
                $el: $(element),
                type: 'video',
                fetchpriority: $(element).attr('fetchpriority') || 'medium',
                tag: null
            };
        });
    },

    /**
     * Returns elements with have 'data-preload' attribute
     *
     * @param {object} $container Container element
     * @returns {object} Other preloadable elements
     */
    function getOtherElements($container) {
        const $elements = $container.find('[data-preload]');
        let array = [];

        $elements.each((_index, item) => {
            const $item = $(item);

            $item.data('preload').forEach((item) => {
                array.push({
                    $el: $item,
                    preload: item,
                    type: 'other',
                    fetchpriority: $item.attr('fetchpriority') || 'medium',
                    tag: null
                });
            });

        });

        return array;
    },
];
