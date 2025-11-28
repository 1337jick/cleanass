import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

$.fn.toggleStickyLayer = createPlugin(function ($container, options) {
    $container.on('change', 'input[type="checkbox"]', function (event) {
        const isSticky = event.target.checked;
        const target = $(options.target).get(0);

        const win = target.contentWindow;
        const jQuery = win.jQuery;
        const $document = jQuery(target.contentDocument);
        const $window = jQuery(win);
        const $sticky = $document.find('.js-toggle-sticky-layer');
        const isUnderPrevious = !!$sticky.closest('.sticky--under-previous').length;

        if (isSticky) {
            $sticky
                .addClass('sticky__layer--sticky')
                .attr('data-scroll', '')
                .attr('data-scroll-sticky', '')
                .css('transform', '');

            if (isUnderPrevious) {
                $sticky.css('padding-top', '');
            }
        } else {
            $sticky
                .removeClass('sticky__layer--sticky')
                .removeAttr('data-scroll')
                .removeAttr('data-scroll-sticky')
                .css('transform', '');
        }

        // Update scroller and trigger resize to recalculate positions and stuff
        const scroller = $window.scroller('instance');
        scroller.scroller.update();

        $window.trigger('resize');
    });
});
