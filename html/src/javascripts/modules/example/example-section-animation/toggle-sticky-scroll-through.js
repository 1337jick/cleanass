import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

$.fn.toggleStickyScrollThrough = createPlugin(function ($container, options) {
    $container.on('change', 'input[type="checkbox"]', function (event) {
        const isChecked = event.target.checked;
        const target = $(options.target).get(0);

        const win = target.contentWindow;
        const jQuery = win.jQuery;
        const $document = jQuery(target.contentDocument);
        const $window = jQuery(win);
        const $sticky = $document.find('.js-toggle-sticky');

        $sticky.toggleClass('sticky--full-height--scroll-through', isChecked);

        // Update scroller and trigger resize to recalculate positions and stuff
        const scroller = $window.scroller('instance');
        scroller.scroller.update();

        $window.trigger('resize');
    });
});
