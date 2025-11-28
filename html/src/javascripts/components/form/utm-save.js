import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import cookie from 'util/cookie';


/**
 * Saving utm tags in cookies
 * Installed in the site wrapper in order to save UTM tags regardless of what page the form is on.
 *
 * @example
 *      <div data-plugin="utmSave"></div>
 */
$.fn.utmSave = createPlugin(function utmSave () {
    const paramsToObject = (entries) => {
        const result = {};

        for(const [key, value] of entries) {
            result[key] = value;
        }
        return result;
    };
    const urlSearchParams = new URLSearchParams(window.location.search);
    const utmParams = paramsToObject(urlSearchParams.entries());
    const utmObj = {};

    if (urlSearchParams.size > 0) {
        for(const key in utmParams) {
            if (key.startsWith('utm_')) {
                utmObj[key] = utmParams[key];
            }
        }
        if (Object.keys(utmObj).length) {
            cookie.set('utm', JSON.stringify(utmObj), 0);
        }
    }
});
