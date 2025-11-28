import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * While input is focused 'is-focused' class is added to it
 * If input value is not empty then 'is-not-empty' class is added to it
 *
 * @example
 *     <div class="form-control form-control--input form-control--float" data-plugin="inputState">
 *         ...
 *     </div>
 */

$.fn.inputState = createPlugin(function ($element) {
    function update() {
        const $inputs = $element.find('input, select, textarea').not('[disabled], [readonly]');

        if ($inputs.length) {
            const isNotEmpty = isAnyInputNonEmpty($inputs);

            // Force value re-check, needed for autofilled values
            $element.find('input, select, textarea').each((index, element) => {
                // eslint-disable-next-line no-unused-vars
                const tmp = element.value;
            });

            if (!$inputs.is('select')) {
                $element.toggleClass('is-focused', $inputs.is(document.activeElement));
            }

            $element.toggleClass('is-not-empty', isNotEmpty);
        }
    }
    function updateDelayed() {
        setTimeout(update, 16);
    }
    function updateLoadDelayed() {
        // For Chrome
        setTimeout(update, 600);
    }
    function isAnyInputNonEmpty($inputs) {
        let isEmpty = true;

        for (let i = 0; i < $inputs.length; i++) {
            const $input = $inputs.eq(i);

            if ($input.is('input[type="date"]')) {
                isEmpty = false;
            } else if ($input.is('input[type="checkbox"]')) {
                if ($input.prop('checked')) {
                    isEmpty = false;
                }
            } else if ($input.is('input[type="radio"]')) {
                if ($input.prop('checked')) {
                    isEmpty = false;
                }
            } else if ($input.is('input, select, textarea')) {
                const value = $input.val() || '';
                if (value.trim().length) {
                    isEmpty = false;
                } else if (!$input.is('select') && $input.css('appearance') === 'menulist-button') {
                    // If there is autofill, then appearance is reported as 'menulist-button' in Chrome
                    // Source: https://medium.com/weekly-webtips/detecting-chrome-autofill-on-page-load-78ea178e4a68
                    // Select element is reported as 'menulist-button' in Chrome always
                    isEmpty = false;
                } else if ($input.is('select')) {
                    // Check if label is empty
                    const option = $input.get(0).options[$input.get(0).options.selectedIndex];
                    if (option.label || option.text) {
                        isEmpty = false;
                    }
                }
            }
        }

        return !isEmpty;
    }

    $element.on('input change focus blur', 'input, select, textarea, [tabindex]', update);
    $element.closest('form').on('reset', updateDelayed);

    updateDelayed();
    updateLoadDelayed();
    update();
});

// On page load make sure autocompleted field labels are positioned correctly,
// for that to happen page needs to be focused
$(window).on('load', () => {
    if (!$(document.activeElement).is('a, button, [role="button"], input, textarea, select, .modal')) {
        document.activeElement.click();
    }
});
