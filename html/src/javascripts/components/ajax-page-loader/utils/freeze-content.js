import $ from 'common/jquery';

/**
 * Make sure content doesn't move, but scroll to the top of the page
 */
export default function freezeContent(content) {
    const $content = $(content);
    const scroller = $.fn.scroller ? $('body').scroller('instance') : null;
    const $html = $('html');

    // We trigger destroy to prevent parallax movement
    // $content.find('*').off('destroyed');

    // Destroy sticky sliders so that position doesn't jump when it's destroyed
    if ($.fn.stickySlider) {
        $content.find('[data-plugin~="stickySlider"]').stickySlider('destroy');
    }

    // Prevent content from visually scrolling
    if (!scroller || !scroller.custom) {
        const scroll = $(window).scrollTop();

        // Prevent content flickering in Edge and Safari
        $content.css({
            transform: 'translateZ(0px)',
        });

        requestAnimationFrame(() => {
            $content
                .css({
                    position: 'absolute',
                    left: 0,
                    top: -scroll + 'px',
                    width: '100vw',
                })
                .data('scroll', scroll);

            // Scroll to top instantly without animation
            $html.addClass('disable-smooth-scrolling');
            $(window).scrollTop(0);

            setTimeout(() => {
                $html.removeClass('disable-smooth-scrolling');
            }, 16);
        });
    } else {
        // Clean up
        const hasScrollableContent = scroller.getScrollableContent();
        scroller.setScrollableContent(null);

        // Preserve classname change from changing the UI
        if (hasScrollableContent) {
            $html.addClass('has-scroll-init has-scroll-smooth').removeClass('no-scroll-smooth');
        }
    }
}
