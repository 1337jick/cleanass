import $ from 'common/jquery';

/**
 * Returns closest scrollable element
 */
function getScrollParent($element, includeHidden) {
    const position = $element.css('position');
    const excludeStaticParent = position === 'absolute';

    if (position === 'fixed' && !$element.closest('.modal').length) {
        return $(window);
    }

    const $section = $element.parent().closest('[data-scroll-section]');

    if ($section.length) {
        return getScrollParent($section);
    } else {
        let $parent = $element;
        while ($parent && $parent[0]) {
            if ($parent[0] === document || $parent[0] === document.body || $parent[0] === window) {
                return $(window);
            }

            // Checking against SVG for firefox
            if ($parent.hasClass('js-scroll-parent-ignore') || $parent.get(0).localName === 'svg') {
                $parent = $parent.parent();
                continue;
            }
            if ($parent.hasClass('js-scroll-parent')) {
                return $parent;
            }
            if ($parent.hasClass('section')) {
                $parent = $parent.parent();
                continue;
            }

            if (excludeStaticParent && $parent.css('position') === 'static') {
                $parent = $parent.parent();
                continue;
            }

            const overflow = $parent.css('overflowY');
            if (overflow === 'auto' || overflow === 'scroll') {
                return $parent;
            } else if (includeHidden && overflow === 'hidden') {
                if ($parent[0].scrollHeight > $parent[0].clientHeight) {
                    return $parent;
                }
            }

            $parent = $parent.parent();
        }

        return $(window);
    }
}

$.fn.scrollParent = function () {
    // When custom scroll is used scrollbars are hidden
    const includeHidden = $.isCustomScroll();
    return getScrollParent(this.eq(0), includeHidden);
};
