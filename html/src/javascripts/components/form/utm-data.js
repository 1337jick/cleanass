import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import cookie from 'util/cookie';


/**
 * Sets saved utm GET parameters as form input value
 * UTM parameters are saved in cookie by $.fn.utmSave plugin
 *
 * @example
 *     {% include 'partials/form/utm.twig' with {} only %}
 *
 * @example
 *     <input data-plugin="utmData" type="hidden" name="utm" value="" />
 */
$.fn.utmData = createPlugin(function utmData ($container) {
    $container.val(cookie.get('utm'));
});
