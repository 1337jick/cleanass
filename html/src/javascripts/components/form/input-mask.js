import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import { MaskInput } from 'maska';

/**
 * Mask input
 */
$.fn.inputMask = createPlugin(function ($element, options) {
    const $input = $element.is('input') ? $element : $element.find('input');

    new MaskInput($input, {
        mask: options.mask ? options.mask.trim() : '',
    });
});
