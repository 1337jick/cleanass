/* eslint no-unused-vars: ["off"] */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/jquery/draggable';
import debounce from 'lodash/debounce';
import map from 'lodash/map';
import each from 'lodash/each';
import isEqual from 'lodash/isEqual';

import numberFormat from 'util/template/number-format';


/**
 * Range input
 */
export default class InputRange {

    static get Defaults () {
        return {
            formatter: 'number',
        };
    }

    constructor (container, opts) {
        const $container  = this.$container  = $(container);
        const $inputs = $container.find('input').not('.js-input-range-ignore');

        // Inputs with numbers
        this.$inputsNumber = $container.parent().find('[data-input-type="number"]');

        this.inputs = map($inputs.toArray(), (input) => $(input));
        this.connectors = [];

        this.options = $.extend({
            'step': parseFloat($inputs.eq(0).attr('step')) || 1,
        }, this.getConstraints(), this.constructor.Defaults, opts);

        this.handles = [];
        this.activeHandle = null;

        $inputs.closest('form').on('reset', debounce(this.updateUI.bind(this), 16));

        this.createStructure();
    }

    /**
     * Get options min, max, step end etc
     *
     * @returns {object} Object of options
     * @protected
     */
    getConstraints () {
        if (this.options) {
            return this.options;
        } else {
            const $input = this.inputs[0];

            return {
                'min': parseFloat($input.attr('min')) || 0,
                'max': parseFloat($input.attr('max')) || 0
            };
        }
    }

    /**
     * Creating the slider markup and enabling handlers
     *
     * @protected
     */
    createStructure () {
        const value = this.value();
        const formatter = InputRange.formatter[this.options.formatter] || InputRange.formatter['default'];

        // Templates
        const templates = map(value, (value, index) => {
            return $(formatter.handle(value, index));
        });

        this.$container.append(templates);

        // Fine connector elements
        this.connectors = map(templates, ($template) => {
            return $template.filter('.js-connector');
        });

        // Fine handle elements
        this.handles = map(templates, ($template) => {
            return $template.filter('.js-handle');
        });

        // Find text elements
        this.texts = map(templates, ($template) => {
            return $template.filter('.js-text');
        });

        // Add listeners
        each(this.handles, ($handle, index) => {
            $handle
                .draggable({
                    'activationDistance': 0,
                    'preventScroll': true
                })
                .on('draggable:start', this.handleDragStart.bind(this, index))
                .on('draggable:move', this.handleDragMove.bind(this))
                .on('draggable:end', this.handleDragEnd.bind(this));
        });

        each(this.inputs, ($input, index) => {
            $input
                .on('input change', this.updateUI.bind(this, null))
                .on('blur', this.blurHandler.bind(this, index))
                .on('focus', this.focusHandler.bind(this, index))
                .on('mouseup', (e)=>{
                    // fix select input in safari
                    e.preventDefault();
                })
                .on('keydown', this.handleKey.bind(this, index));
        });

        this.$inputsNumber.on('input change', this.inputChangeHandler.bind(this));
        this.$inputsNumber.on('change', this.setMinMaxValue.bind(this));
        this.$container.on('input change', this.handlesChangeHandler.bind(this));

        if (this.connectors.length === 1) {
            this.$container.addClass('form-control-range--single');
        }

        this.updateUI();
    }

    /**
     * Focus on the slider
     *
     * @protected
     */
    focusHandler(index) {
        this.handles[index].addClass('is-focused');
    }

    /**
     * Defocus on the slider
     *
     * @protected
     */
    blurHandler(index) {
        this.handles[index].removeClass('is-focused');
    }

    /**
     * Processes sliders and inserts their values into visible fields
     *
     * @protected
     */
    handlesChangeHandler() {
        const $currentNumberInputs = this.$inputsNumber;
        const [firstInputValue, secondInputValue] = this.$container.find('input').map((index, input) => this.normalizeValue([$(input).val()])).get();
        const formattedFirstNumber = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0
        }).format(firstInputValue);

        const formattedSecondNumber = new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0
        }).format(secondInputValue);

        // value without ₽
        const firstInputValueString = formattedFirstNumber.replace(/[₽]/g, '').trim();
        const secondInputValueString = formattedSecondNumber.replace(/[₽]/g, '').trim();

        $currentNumberInputs.first().val(firstInputValueString);
        if (this.connectors.length === 2) {
            $currentNumberInputs.last().val(secondInputValueString);
        }
    }

    /**
     * Processes visible fields and inserts their values into sliders
     *
     * @protected
     */
    inputChangeHandler(event) {
        const $currentInput = $(event.currentTarget);
        const $currentNumberInputs = this.$inputsNumber;

        const $firstInput = $currentNumberInputs.first();
        const $secondInput = $currentNumberInputs.last();

        let minVal = Number($firstInput.val().replace(/\s/g, ''));
        let maxVal = Number($secondInput.val().replace(/\s/g, ''));

        if (this.connectors.length === 1) {
            if (minVal < this.getMin()) {
                minVal = this.getMin();
            } else if (minVal > this.getMax()) {
                minVal = this.getMax();
            }
        } else if ($currentInput.is($firstInput)) {
            if (minVal < this.getMin()) {
                minVal = this.getMin();
            } else if (minVal > maxVal) {
                minVal = maxVal;
            }
        } else if ($currentInput.is($secondInput)) {
            if (maxVal > this.getMax()) {
                maxVal = this.getMax();
            } else if (maxVal < minVal) {
                maxVal = minVal;
            }
        }

        const $rangeInputs = this.$container.find('input[type="range"]');

        $rangeInputs.first().val(minVal);
        $rangeInputs.last().val(maxVal);

        const values = [minVal, maxVal];
        this.updateUI(values);

        if (event.type === 'change') {
            // Trigger change event so that other plugin could detect the change
            $rangeInputs.change();
        }
    }

    /**
     * Checking fields for minimum and maximum values
     *
     * @param {event} e Event of input
     * @protected
     */
    setMinMaxValue(e) {
        const $target = $(e.currentTarget);
        const value = parseInt($target.val().replace(new RegExp(' ', 'g'), ''), 10);

        if ($target.parent().hasClass('js-form-control-min') && value < this.getMin()) {
            $target.val(this.getMin());
        }

        if ($target.parent().hasClass('js-form-control-min') && value > this.getMax()) {
            $target.val(this.getMax());
        }

        if ($target.parent().hasClass('js-form-control-max') && value > this.getMax()) {
            $target.val(this.getMax());
        }

        if ($target.parent().hasClass('js-form-control-max') && value < this.getMin()) {
            $target.val(this.getMin());
        }
        this.handlesChangeHandler();
    }

    /**
     * Get/Set value
     * If the parameter is passed, it sets the value, otherwise it returns the value.
     *
     * @param {array} value Array of values
     * @returns {array} Array of values
     */
    value (value = null) {
        const inputs = this.inputs;
        const currentValue = map(inputs, ($input) => $input.val());

        if (value !== null) {
            // Set
            const normalizedValue = this.normalizeValue(value);

            if (!isEqual(normalizedValue, currentValue)) {
                let $inputs = $();

                each(inputs, ($input, index) => {
                    $input.val(Math.round(normalizedValue[index]));
                    $inputs = $inputs.add($input);
                });

                $inputs.change();
            }
        } else {
            // Get
            return this.normalizeValue(currentValue);
        }
    }

    /**
     * Increase value
     *
     * @param {number} handle Number of handle
     * @param {number} multiplier Value increase multiplier
     */
    increase (handle, multiplier = 1) {
        const value = this.value();

        value[handle] += this.options.step * multiplier;
        this.value(value);
    }

    /**
     * Decrease value
     *
     * @param {number} handle Number of handle
     * @param {number} multiplier Value decrease factor
     */
    decrease (handle, multiplier = 1) {
        const value = this.value();

        value[handle] -= this.options.step * multiplier;
        this.value(value);
    }

    /**
     * Converting input value to percentage
     *
     * @param {number} value Input value
     * @returns {number} Percent of value
     * @protected
     */
    valueComponentToPercentage (value) {
        const constraints = this.getConstraints();
        const percentage = (value - constraints.min) / (constraints.max - constraints.min);

        return percentage;
    }

    /**
     * Converting percentage to input value
     *
     * @param {number} percent Percent of value
     * @returns {number} Input value
     * @protected
     */
    percentageToValue (percent) {
        const constraints = this.getConstraints();
        return (constraints.max - constraints.min) * Math.max(0, Math.min(1, percent)) + constraints.min;
    }

    /**
     * Convert input value to slider width
     *
     * @param {number} value Input value
     * @returns {number} Slider width
     * @protected
     */
    valueComponentToPx (value) {
        const percentage = this.valueComponentToPercentage(value);
        return percentage * this.$container.width();
    }

    /**
     * Converting the width of a slider to an input value
     *
     * @param {number} px Slider width in pixels
     * @returns {number} Converted value
     * @protected
     */
    pxToValueComponent (px) {
        const constraints = this.getConstraints();
        const step = this.options.step;
        const percentage = Math.min(1, Math.max(0, px / this.$container.width()));

        let value = this.percentageToValue(percentage);

        if (value !== constraints.min && value !== constraints.max) {
            value = Math.round(value / step) * step;
        }

        return this.normalizeValue([value])[0];
    }

    /**
     * Converts to numbers and sorts
     *
     * @param {array} values Array of values
     * @returns {array} Array of sorted values
     * @protected
     */
    normalizeValue (values) {
        const constraints = this.getConstraints();

        return map(values, (value) => {
            const num = parseFloat(value) || 0;
            return Math.min(constraints.max, Math.max(constraints.min, num));
        }).sort((a, b) => {
            return a > b ? 1 : (a === b ? 0 : -1);
        });
    }

    /**
     * Handle drag start event
     * Save drag information, attach event listeners
     *
     * @param {object} event Event
     * @protected
     */
    handleDragStart (handle, event, data) {
        data.memory.lineOffset = 0;
        data.memory.lineWidth  = this.$container.width();
        data.memory.startValue = this.value()[handle];
        data.memory.startOffset = this.valueComponentToPx(data.memory.startValue);

        this.activeHandle = handle;
        this.handles[handle].addClass('is-active');
    }

    /**
     * Handle drag move event
     * Calculate value, update input and UI
     *
     * @param {object} event Event
     * @protected
     */
    handleDragMove (event, data) {
        const inputs = this.inputs;
        const offset = data.memory.startOffset + data.deltaXY[0];
        const value  = Math.round(this.pxToValueComponent(offset));
        const handle = this.activeHandle;

        inputs[handle].val(value);

        // Validate and swap input values if needed
        const inputValues = map(inputs, ($input) => parseFloat($input.val()));
        let activeHandleBefore = inputValues.indexOf(value);

        inputValues.sort((a, b) => {
            return a > b ? 1 : (a === b ? 0 : -1);
        });

        let activeHandleAfter = inputValues.indexOf(value);

        if (activeHandleBefore !== activeHandleAfter) {
            each(inputValues, (value, index) => {
                inputs[index].val(value);
            });

            // Change active handle to make sure we are updating correct
            // input on next handleDragMove call
            this.activeHandle = activeHandleAfter;
        }

        // Trigger event to update UI
        inputs[handle].trigger('input');
    }

    /**
     * Handle drag end event
     *
     * @param {object} event Event
     * @protected
     */
    handleDragEnd() {
        const arrayHandles = this.handles;

        for (var index = 0; index < arrayHandles.length; ++index) {
            arrayHandles[index].removeClass('is-active');
        }

        // Trigger change event
        this.inputs[this.activeHandle].change();
    }

    /**
     * Handle keyboard while user has focused handle
     *
     * @param {object} event Event
     */
    handleKey (handle, event) {
        if (event.which === 33 || (event.shiftKey && event.which === 39)) { // page up, shift + right
            this.increase(handle, 10);
            event.preventDefault();
        } else if (event.which === 34 || (event.shiftKey && event.which === 37)) { // page down, shift + left
            this.decrease(handle, 10);
            event.preventDefault();
        } else if (event.which === 37 || event.which === 40) { // left, down
            this.decrease(handle);
            event.preventDefault();
        } else if (event.which === 38 || event.which === 39) { // right, up
            this.increase(handle);
            event.preventDefault();
        }
    }

    /**
     * Update UI
     *
     * @param {object} value
     */
    updateUI (value) {
        const formatter = InputRange.formatter[this.options.formatter] || InputRange.formatter['default'];

        if (!Array.isArray(value) || typeof value[0] !== 'number' || typeof value[1] !== 'number') {
            value = this.value();
        }

        each(this.handles, (handle, index) => {
            handle.css('transform', `translateX(${ this.valueComponentToPercentage(value[index]) * 100 }%)`);
        });

        each(this.texts, (text, index) => {
            if (isNaN(value[index])) {
                text.html('-');
            } else {
                text.html(formatter.text(value[index], index));
            }
        });

        each(this.connectors, ($connector, index) => {
            const valueFrom = (index === 0 ? this.getConstraints().min : value[index - 1]);
            const valueTo   = value[index];

            $connector.css('transform', `translateX(${ this.valueComponentToPercentage(valueFrom) * 100 }%) scaleX(${ (this.valueComponentToPercentage(valueTo) - this.valueComponentToPercentage(valueFrom)) })`);
        });
    }

    /**
     * Change min value
     *
     * @param {number} min Min value
     */
    setMin (min) {
        if (this.options.min !== min) {
            each(this.inputs, ($input) => $input.attr('min', min));
            this.options.min = min;
            this.updateUI(this.value());
        }
    }

    /**
     * Change max value
     *
     * @param {number} max Max value
     */
    setMax (max) {
        if (this.options.max !== max) {
            each(this.inputs, ($input) => $input.attr('max', max));
            this.options.max = max;
            this.updateUI(this.value());
        }
    }

    /**
     * Returns max value
     *
     * @returns {number} Max value
     */
    getMax () {
        return this.options.max;
    }

    /**
     * Returns min value
     *
     * @returns {number} Max value
     */
    getMin () {
        return this.options.min;
    }

}

$.fn.range = createPlugin(InputRange, {
    'api': ['instance', 'value', 'increase', 'decrease', 'setMin', 'setMax', 'getMax', 'getMin']
});

InputRange.formatter = $.fn.range.formatter = {
    'default': {
        'handle': function (_value, index) {
            return `
                <div class="form-control-range__connector form-control-range__connector--${ index + 1 } js-connector"></div>
                <div class="form-control-range__handle js-handle" tabindex="-1">
                    <span class="form-control-range__handle__pin"></span>
                </div>
            `;
        },
        'text': function (value, index) {
            const text = numberFormat(value, 0);
            return `${ text }`;
        }
    }
};
