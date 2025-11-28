import $ from 'common/jquery';
import 'util/jquery/find-element';

/**
 * Returns element relative to which element position and size should be calculated
 *
 * @param {JQuery} $container Container element
 * @param {string|null} selector CSS selector for measure element or null
 * @returns {JQuery} Element
 * @protected
 */
export default function getMeasureElement($container, selector) {
    if (typeof selector === 'function') {
        return selector($container);
    } else {
        let $element = selector ? $container.closest(selector) : $();

        if (selector && !$element.length) {
            $element = $container.findElement(selector);
        }

        if (selector && (!$element || !$element.length)) {
            console.error('Parallax plugin failed to find measureSelector element\n\tselector:', selector, '\n\telement:', $container.get(0));
        }

        return $element && $element.length ? $element : $container;
    }
}
