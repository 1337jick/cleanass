import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * Show example code and hide link
 */
$.fn.exampleCodeToggle = createPlugin(function ($link) {
    $link.on('click returnkey', () => {
        const $block = $link.closest('.example-code');
        $block.toggleClass('example-code--collapsed').trigger('resize');
    });
});
