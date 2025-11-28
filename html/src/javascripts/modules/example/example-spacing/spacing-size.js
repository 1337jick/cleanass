import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * Show example code and hide link
 */
$.fn.exampleSpacingSize = createPlugin(function ($container) {
    $container.on('focus mouseenter', () => {
        $container.find('.js-example-spacing-size').text(`${ $container.width() }px`);
    });
});
