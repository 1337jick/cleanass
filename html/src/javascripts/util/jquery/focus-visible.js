import $ from 'common/jquery';

/**
 * jQuery special event for focusin-visible
 *
 * @example
 *     $element.one('focusin-visible', function () {});
 */
$.event.special['focusin-visible'] = {
    add: function (handleObj) {
        let keyboardNavKeyUsed = false;

        $(this).on(`focusin.${handleObj.guid}`, () => {
            if (handleObj.handler && keyboardNavKeyUsed) {
                handleObj.handler();
            }
        });

        $(document.body).on(`keydown.${handleObj.guid}`, (event) => {
            if (event.key === 'Tab') {
                keyboardNavKeyUsed = true;
            }
        });
        $(document.body).on(`keyup.${handleObj.guid}`, (event) => {
            if (event.key === 'Tab') {
                keyboardNavKeyUsed = false;
            }
        });
    },
    remove: function (handleObj) {
        $(this).off(`focusin.${handleObj.guid}`);
        $(document.body).on(`keydown.${handleObj.guid}`);
        $(document.body).on(`keyup.${handleObj.guid}`);
    },
};

/**
 * jQuery special event for focusout-visible
 *
 * @example
 *     $element.one('focusin-visible', function () {});
 */
$.event.special['focusout-visible'] = {
    add: function (handleObj) {
        let isFocusedIn = false;

        $(this).on(`focusin-visible.${handleObj.guid}`, () => {
            isFocusedIn = true;
        });
        $(this).on(`focusout.${handleObj.guid}`, () => {
            if (handleObj.handler && isFocusedIn) {
                isFocusedIn = false;
                handleObj.handler();
            }
        });
    },
    remove: function (handleObj) {
        $(this).off(`focusin-visible.${handleObj.guid}`);
        $(this).off(`focusout.${handleObj.guid}`);
    },
};
