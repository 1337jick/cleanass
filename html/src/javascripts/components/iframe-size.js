import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * Plugin which sets width and height CSS variables for element
 */
$.fn.iframeSize = createPlugin(function ($container) {
    const observer = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
            const borderBoxSize = entry.borderBoxSize?.[0];

            if (borderBoxSize) {
                $container.css({
                    '--iframe-width': `${ borderBoxSize.inlineSize }px`,
                    '--iframe-height': `${ borderBoxSize.blockSize }px`,
                });
            }
        });
    });

    observer.observe($container.get(0));
});
