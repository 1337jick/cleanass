import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * Field component to track which page of the site the form was submitted from
 *
 * @example
 *     {% include 'partials/form/pathname.twig' with {} only %}
 *
 * @example
 *     <input data-plugin="pagePathname" type="hidden" name="currentPageLink" value="" />
 */
$.fn.pagePathname = createPlugin(function pagePathname ($container) {
    $container.val(window.location.pathname);
});
