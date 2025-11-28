import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import Tooltip from 'components/tooltip/tooltip';

/**
 * Tooltip component
 */
export default class Popover extends Tooltip {
    static get Defaults() {
        return $.extend({}, Tooltip.Defaults, {
            // Space separated list of events which to listen to
            // Valid events are 'hover' 'focus' 'keyboard' 'click'
            events: 'hover focus keyboard click',

            // Tooltip modifier classname, used when extending Tooltip class
            modifierClassName: 'tooltip--popover',
        });
    }
}

$.fn.popover = createPlugin(Popover, {
    api: ['show', 'hide', 'enable', 'disable', 'ready', 'update', 'instance'],
});
