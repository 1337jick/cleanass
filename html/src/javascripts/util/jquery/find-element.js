import $ from 'common/jquery';

/**
 * Find element
 * Similar to .find(selector)
 *
 * @param {string} selector CSS selector
 * @param {string} [direction="children"] Search 'children', 'parents' or 'all'
 * @returns {jQuery|null} Elements or null if there were no elements
 */
$.fn.findElement = function findElement(selector, direction = 'children') {
    if (!selector) return null;
    let $matches = $();
    let $context = null;

    if (typeof selector === 'string' && selector.indexOf(':root ') === 0) {
        selector = selector.replace(':root ', '');
        $context = $(document);
    }

    this.each(function () {
        const $self = $context || $(this);
        let $selfMatches = $();

        if (direction === 'children' || direction === 'all') {
            $selfMatches = $selfMatches.add($self.find(selector).addBack(selector));
        }
        if (direction === 'parents' || direction === 'all') {
            $selfMatches = $selfMatches.add($self.closest(selector).addBack(selector));
        }

        // If there are multiple wrappers, then make sure elements which were found are
        // in the same content wrapper we are looking for.
        // This is needed when AjaxPageLoader is used to prevent old page elements
        // from being found
        if ($('.js-page-content-wrapper').length > 1) {
            const $wrapper = $(this).closest('.js-page-content-wrapper');

            if ($wrapper.length) {
                $selfMatches = $selfMatches.filter(function () {
                    const $element = $(this);
                    const $elementWrapper = $element.closest('.js-page-content-wrapper');

                    return !$elementWrapper.length || $wrapper.is($elementWrapper);
                });
            }
        }

        $matches = $matches.add($selfMatches);
    });

    return $matches.length ? $matches : null;
};
