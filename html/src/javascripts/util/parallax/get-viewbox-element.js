/**
 * Returns element which limits container visibility
 *
 * @param {JQuery} $container Container element
 * @param {JQuery} $scrollParent Scroll parent element
 * @returns {JQuery} Element
 */
export default function getViewBoxElement($container, $scrollParent) {
    let $viewBox = $container.parent();

    while ($viewBox.length && !$viewBox.is('body') && !$viewBox.is($scrollParent)) {
        $viewBox = $viewBox.parent();

        if (
            ($viewBox.css('overflow') === 'hidden' || $viewBox.is('[data-scroll-section]')) &&
            $viewBox.css('position') !== 'sticky' &&
            !$viewBox.is('[data-scroll-sticky], [data-native-sticky], .js-scroll-parent-ignore, svg')
        ) {
            // If element is parallax or sticky, we ignore it since we can't get
            // correct measuremenets if that element is moving.
            // We also ignore SVG elements because they don't work correctly in Safari (browser bug).
            break;
        }
    }

    return $viewBox.is('body') || $viewBox.is($scrollParent) ? null : $viewBox;
}
