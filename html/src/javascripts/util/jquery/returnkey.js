import $ from 'common/jquery';

/**
 * jQuery special event for detecting single return key press
 *
 * @example
 *     $('.btn').on('tap returnkey', ...);
 */
$.event.special.returnkey = {
    delegateType: 'keydown',
    bindType: 'keydown',
    handle: function (event) {
        var handleObj = event.handleObj;
        var ret = null;

        if (event.which === 13) {
            event.type = handleObj.origType;
            ret = handleObj.handler.apply(this, arguments);
            event.type = handleObj.type;
            return ret;
        }
    },
};

$.event.special.spacekey = {
    delegateType: 'keydown',
    bindType: 'keydown',
    handle: function (event) {
        var handleObj = event.handleObj;
        var ret = null;

        if (event.which === 32) {
            event.type = handleObj.origType;
            ret = handleObj.handler.apply(this, arguments);
            event.type = handleObj.type;
            return ret;
        }
    },
};
