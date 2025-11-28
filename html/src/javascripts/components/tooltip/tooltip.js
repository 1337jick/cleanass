import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import omit from 'lodash/omit';

import 'util/jquery/focus-visible';
import detect from 'util/detect';
import { position } from 'util/position/position';
import namespace from 'util/namespace';
import 'util/jquery/find-element';

const ENUM_HOVERED = 0;
const ENUM_FOCUSED = 1;
const ENUM_CLICKED = 2;
const ENUM_PROGRAMMATIC = 3;
const ENUM_DISABLED = 4;

/**
 * Tooltip component
 */
export default class Tooltip {
    static get Defaults() {
        return {
            // Text for tooltip content, optional
            // `title` is an alias of `text`
            text: null,
            title: null,

            // HTML for tooltip content, optional
            content: null,

            // Tooltip element
            // Optional, if not specified will use aria-describedby to find element
            // and if not found then will generate it using `text` / `title` / `content` as content
            element: null,

            // Reference element, element relative which tooltip will be positioned
            // Optional, by default container element
            reference: null,

            // Reference element selector, element relative which tooltip will be positioned
            // Optional, by default container element
            referenceSelector: null,

            // Trigger element, element to which event listeners areadded
            // Optional, by default container element
            trigger: null,

            // Trigger element selector, element to which event listeners areadded
            // Optional, by default container element
            triggerSelector: null,

            // Element selector inside of which tooltip will be placed
            // Optional, by default will be positioned based on strategy
            parentSelector: null,

            // Close button selector
            closeSelector: '.js-tooltip-close',

            // Space separated list of events which to listen to
            // Valid events are 'hover' 'focus' 'keyboard' 'click'
            events: 'hover focus keyboard',

            // Strategy, either 'absolute' or 'fixed'
            // Optional, by default 'absolute'
            // 'absolute' - element is `position: absolute` and inside the section
            // 'fixed' - element is `position: fixed` and outside the main content
            strategy: null,

            // Tooltip modifier classname
            className: 'ui-dark',

            // Tooltip modifier classname, used when extending Tooltip class
            modifierClassName: '',

            // Force visible, can be later adjusted using .show() and .hide() API methods
            visible: false,

            // User can hover and interact tooltip
            interactive: false,

            // Tooltip placement, floating UI option
            placement: 'top',

            // Move across axis, floating UI option
            crossAxis: true,

            // Arrow options, floating UI option
            arrow: {
                element: '.tooltip__triangle',
                padding: 10,
            },

            // Margin between tooltip and viewport, floating UI marginMiddleware option 'padding'
            // Can be a number or an object with specific sides; unspecified side is automatically 0
            // margin: { top: 80, left: 20, right: 20 },
            margin: 20,

            // Other options from floating UI
            // @see https://floating-ui.com/docs/computePosition
            // @see https://floating-ui.com/docs/autoPlacement#options
            // @see https://floating-ui.com/docs/flip#options
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;

        const $reference = this.options.reference instanceof jQuery && this.options.reference.length ? this.options.reference : null;
        const $trigger = this.options.trigger instanceof jQuery && this.options.trigger.length ? this.options.trigger : null;

        this.$tooltip = this.options.element instanceof jQuery && this.options.element.length ? this.options.element : null;
        this.$reference = $reference || $container.findElement(this.options.referenceSelector, 'all') || $container;
        this.$trigger = $trigger || $container.findElement(this.options.triggerSelector, 'all') || $container;
        this.events = this.options.events.trim().split(' ');
        this.ns = namespace();
        this.positionFunction = null;

        // Internal state
        this.state = {
            [ENUM_HOVERED]: false,
            [ENUM_FOCUSED]: false,
            [ENUM_CLICKED]: false,
            [ENUM_PROGRAMMATIC]: this.options.visible, // Forced visible through the code .show(), .hide()
            [ENUM_DISABLED]: false,
        };
        this.visible = this.state[ENUM_HOVERED] || this.state[ENUM_FOCUSED] || this.state[ENUM_CLICKED] || this.state[ENUM_PROGRAMMATIC];

        this.delayTimer = null;

        this.create();
        this.listen();
    }

    /**
     * Convert a value to selector, used for describedby
     * Value can be space separated list of IDs
     *
     * @param {string} value Value
     * @returns {string} CSS selector
     * @protected
     */
    valueToSelector(value) {
        return value
            .trim()
            .split(' ')
            .filter((value) => !!value.trim())
            .map((value) => `#${$.escapeSelector(value)}`)
            .join(',');
    }

    /**
     * Create a tooltip or get existing tooltip
     *
     * @protected
     */
    create() {
        const describedby = this.$container.attr('aria-describedby') || this.$container.attr('aria-labelledby');
        let created = false;

        if (this.$tooltip) {
            // Tooltip `element` was passed in options
            this.createFromElement();
        } else if (describedby) {
            // Use aria-describedby attribute to find tooltip element
            this.createFromAttribute(describedby);
        } else if (this.options.title || this.options.text || this.options.content) {
            // Create tooltip element from title / text / content
            this.createFromText();
            created = true;
        } else {
            throw new Error('Tooltip plugin is missing a `text` or `content` option or element is missing `aria-describedby` attribute');
        }

        // Set tabindex attribute
        if (this.events.includes('focus') && !this.$trigger.closest('[tabindex], a[href], button, input, select, textarea').length) {
            this.$trigger.attr('tabindex', '0');
        }

        // Interactive
        if (this.options.interactive) {
            this.$tooltip.addClass('tooltip--interactive');
        }

        // Visibility state
        if (this.$tooltip.hasClass('tooltip--visible')) {
            this.state[ENUM_PROGRAMMATIC] = true;
            this.visible = true;
        } else if (this.visible) {
            this.showElement();
        } else {
            this.$tooltip.addClass('is-hidden');
        }

        // Position tooltip
        this.position(created);
    }

    /**
     * Find tooltip from 'element' option
     *
     * @protected
     */
    createFromElement() {
        // Tooltip element was passed in options
        const id = this.$tooltip.attr('id') || `tooltip-${this.ns}`;

        this.$tooltip.attr('role', 'tooltip');
        this.$tooltip.attr('id', id);

        if (!this.$container.attr('aria-describedby')) {
            this.$container.attr('aria-describedby', id);
        }

        // 'aria-label' is not compatible with 'aria-describedby' and 'aria-labelledby'
        this.$container.removeAttr('aria-label');

        if (!this.$tooltip.find('.tooltip__animation').length) {
            // Wrap content in tooltip__animation
            this.$tooltip.wrapInner('<div class="tooltip__animation" />');
        }
    }

    /**
     * Find tooltip using describedby attribute value
     *
     * @param {string} describedby Aria `aria-describedby` attribute value
     * @protected
     */
    createFromAttribute(describedby) {
        // Use aria-describedby to find tooltip element
        const selector = this.valueToSelector(describedby);
        this.$tooltip = $(selector);

        if (!this.$tooltip.length) {
            throw new Error(`Tooltip not found for \`aria-describedby="${describedby}"\`, used CSS selector \`${selector}\``);
        } else {
            this.$tooltip.attr('role', 'tooltip');

            if (!this.$tooltip.find('.tooltip__animation').length) {
                // Wrap content in tooltip__animation
                this.$tooltip.wrapInner('<div class="tooltip__animation" />');
            }
        }
    }

    /**
     * Create tooltip element from title/text/content options
     *
     * @protected
     */
    createFromText() {
        // Create tooltip element
        const id = `tooltip-${this.ns}`;
        const withHTML = !!this.options.content;

        this.$container.attr('aria-describedby', id);

        // 'aria-label' is not compatible with 'aria-describedby' and 'aria-labelledby'
        this.$container.removeAttr('aria-label');

        this.$tooltip = $(`
            <div id="${id}" class="tooltip ${this.options.modifierClassName} ${this.options.className}" role="tooltip">
                <div class="tooltip__animation">
                    <span class="tooltip__triangle"></span>
                    <div class="tooltip__content ${withHTML ? 'js-tooltip-text' : ''}">
                        ${withHTML ? '' : '<p class="leading-trim js-tooltip-text"></p>'}
                    </div>
                </div>
            </div>
        `);

        if (withHTML) {
            this.$tooltip.find('.js-tooltip-text').html(this.options.content);
        } else {
            this.$tooltip.find('.js-tooltip-text').text(this.options.title || this.options.text);
        }
    }

    /**
     * Position tooltip
     *
     * @protected
     */
    position(created) {
        if (this.options.parentSelector) {
            // Add to whole content to prevent clipping
            let $parent = this.$container.closest(this.options.parentSelector);

            if (!$parent.length) {
                $parent = $(this.options.parentSelector);
            }

            if ($parent.length) {
                $parent.append(this.$tooltip);
            } else {
                throw new Error(`Tooltip parent not found \`${this.options.parentSelector}\``);
            }
        } else if (this.options.strategy === 'fixed') {
            // Add to whole content to prevent clipping
            const $parent = this.$container.closest('.js-page-content, .modal__content, body');
            $parent.append(this.$tooltip);
        } else if (this.options.strategy === 'absolute' || created) {
            // Add to section if tooltip was not already in DOM or if strategy was explicity set as 'absolute'
            const $parent = this.$container.parent().closest('.section, .modal__content').addBack().eq(0);
            $parent.append(this.$tooltip);
        }

        if (created) {
            this.$tooltip.plugins();
        }

        // Convert to position compatible
        const options = omit(this.options, ['text', 'content', 'interactive', 'referenceSelector', 'triggerSelector', 'parentSelector', 'events', 'modifierClassName', 'className', 'interactive']);
        options.padding = options.margin;
        delete options.margin;

        this.positionFunction = position(this.$tooltip, this.$reference, options);
    }

    /**
     * Add event listeners
     *
     * @protected
     */
    listen() {
        const events = this.events;

        if (events.includes('focus')) {
            this.$trigger.on('focusin-visible', this.handleFocus.bind(this));
            this.$trigger.on('focusout-visible', this.handleHide.bind(this, ENUM_FOCUSED));
        }
        if (events.includes('keyboard')) {
            this.$trigger.on('keydown', this.handleKey.bind(this));
        }

        if (events.includes('hover') && detect.hasHoverSupport()) {
            this.$trigger.on('mouseenter', this.handleShow.bind(this, ENUM_HOVERED));
            this.$trigger.on('mouseleave', this.handleHide.bind(this, ENUM_HOVERED));

            if (this.options.interactive) {
                this.$tooltip.on('mouseenter', this.handleShow.bind(this, ENUM_HOVERED));
                this.$tooltip.on('mouseleave', this.handleHide.bind(this, ENUM_HOVERED));
            }
        }

        // On touch devices for 'hover' events use 'click' because there is no hover
        if (events.includes('click') || (events.includes('hover') && !detect.hasHoverSupport())) {
            this.$trigger.on('click returnkey', this.handleClick.bind(this));
        }

        // If tooltip is interactive and close selector is provided, then add event listener to close button
        if (this.options.interactive && this.options.closeSelector) {
            // We use pointerup instead of click because switching between radio buttons triggers click eventtoo
            this.$tooltip.on('pointerup returnkey', this.options.closeSelector, this.hide.bind(this, true));
        }
    }

    /**
     * Hide tooltip
     *
     * @protected
     */
    hideElement() {
        this.$tooltip.attr('aria-hidden', true);
        this.$trigger.attr('data-tooltip-expanded', false);

        this.$tooltip.transitionstop(() => {
            this.$tooltip.transition({
                transition: ($el) => { $el.removeClass('tooltip--visible'); },
                after: ($el) => {
                    $el.addClass('is-hidden');

                    // Stop auto tracking and positioning
                    if (this.positionFunction) {
                        this.positionFunction.disable();
                    }
                },
            });
        });

        if (this.delayTimer) {
            clearTimeout(this.delayTimer);
            this.delayTimer = null;
        }

        $(document.body).off(`click.${this.ns}`);
    }

    /**
     * Show tooltip
     *
     * @protected
     */
    showElement() {
        this.$tooltip.transitionstop(() => {
            this.$tooltip.transition({
                before: ($el) => {
                    $el.removeClass('is-hidden');

                    // Start auto tracking and positioning
                    if (this.positionFunction) {
                        this.positionFunction.enable();
                    }

                    // Update tooltip position
                    requestAnimationFrame(() => {
                        this.update();
                    });
                },
                transition: ($el) => { $el.addClass('tooltip--visible'); },
            });
        });

        this.$tooltip.attr('aria-hidden', false);
        this.$trigger.attr('data-tooltip-expanded', true);

        if (this.delayTimer) {
            clearTimeout(this.delayTimer);
            this.delayTimer = null;
        }

        // Add global event click listener to observe clicking outside the container
        if (this.events.includes('click') || (this.events.includes('hover') && !detect.hasHoverSupport())) {
            $(document.body).on(`click.${this.ns}`, this.handleClickOutside.bind(this));
        }
    }

    /**
     * Hide with delay
     *
     * @protected
     */
    hideElementDelayed() {
        if (!this.delayTimer) {
            this.delayTimer = setTimeout(this.hideElement.bind(this), 60);
        }
    }

    /**
     * Update tooltip visibility
     *
     * @protected
     */
    updateElement() {
        const visible = this.state[ENUM_HOVERED] || this.state[ENUM_FOCUSED] || this.state[ENUM_CLICKED] || this.state[ENUM_PROGRAMMATIC];

        if (this.visible !== visible) {
            this.visible = visible;

            if (visible) {
                this.showElement();
            } else {
                this.hideElementDelayed();
            }
        }
    }

    /**
     * Handle show event
     *
     * @param {string} type State type
     * @protected
     */
    handleShow(type) {
        if (!this.state[ENUM_DISABLED]) {
            this.state[type] = true;
            this.updateElement();
        }
    }

    /**
     * Handle hide event
     *
     * @param {string} type State type
     * @protected
     */
    handleHide(type) {
        if (!this.state[ENUM_DISABLED]) {
            this.state[type] = false;
            this.updateElement();
        }
    }

    /**
     * Handle toggle event
     *
     * @param {string} type State type
     * @protected
     */
    handleToggle(type) {
        if (!this.state[ENUM_DISABLED]) {
            this.state[type] = !this.state[type];
            this.updateElement();
        }
    }

    /**
     * Handle click event
     *
     * If item is a link and tooltip is visible, then allow click browser action instead
     * of toggling
     *
     * @param {object} event Event
     * @protected
     */
    handleClick(event) {
        if (this.visible) {
            // Allow native action, this is needed if trigger element is clickable
            // On touch devices first click will show tooltip and in second click
            // allows native action
        } else {
            event.preventDefault();
        }

        this.handleToggle(ENUM_CLICKED);
    }

    /**
     * Handle click outside the tooltip
     *
     * @param {object} event Event
     * @protected
     */
    handleClickOutside(event) {
        const $target = $(event.target);

        // Make sure click is not on event element, that's already handled by handleClick
        if (!$target.closest(this.$trigger).length) {
            // If user clicked outside tooltip or tooltip is not interactive, then hide
            if (!$target.closest(this.$tooltip).length || !this.options.interactive) {
                this.handleHide(ENUM_CLICKED);
            }
        }
    }

    /**
     * On focus show tooltip if focus was received using keyboard
     *
     * @protected
     */
    handleFocus() {
        this.handleShow(ENUM_FOCUSED);
    }

    /**
     * According to ARIA requirements hitting escape key must hide
     * the tooltip
     *
     * @param {object} event Event
     * @protected
     */
    handleKey(event) {
        if (event.key === 'Escape' && !this.state[ENUM_DISABLED]) {
            this.state[ENUM_HOVERED] = false;
            this.state[ENUM_FOCUSED] = false;
            this.state[ENUM_CLICKED] = false;
            this.state[ENUM_PROGRAMMATIC] = false;
            this.updateElement();
        }
    }

    /**
     * Show tooltip programmatically
     */
    show() {
        this.handleShow(ENUM_PROGRAMMATIC);
    }

    /**
     * Hide tooltip programmatically
     *
     * @param {boolean} [forced=false] Force hide element
     */
    hide(forced = false) {
        if (forced) {
            this.state[ENUM_HOVERED] = false;
            this.state[ENUM_FOCUSED] = false;
            this.state[ENUM_CLICKED] = false;
            this.state[ENUM_PROGRAMMATIC] = false;
            this.updateElement();
        } else {
            this.handleHide(ENUM_PROGRAMMATIC);
        }
    }

    /**
     * Force update tooltip position
     *
     * @protected
     */
    update() {
        if (this.visible && this.positionFunction) {
            this.positionFunction.update();
        }
    }

    /**
     * Disable tooltip
     * Tooltip is hidden and won't be shown until it's enabled
     */
    disable() {
        this.state[ENUM_DISABLED] = true;
    }

    /**
     * Enable tooltip
     */
    enable() {
        this.state[ENUM_DISABLED] = false;
    }

    /**
     * Lazy loaded tooltip has .ready method which is resolved when
     * tooltip is loaded and ready
     *
     * @returns {Promise<JQuery>}
     */
    ready () {
        return Promise.resolve(this.$container);
    }
}

$.fn.tooltip = createPlugin(Tooltip, {
    api: ['show', 'hide', 'enable', 'disable', 'ready', 'update', 'instance'],
});
