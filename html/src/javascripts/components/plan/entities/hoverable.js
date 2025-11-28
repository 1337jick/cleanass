import { effect } from 'lib/signal/signal';
import detect from 'util/detect';

import Entity from 'components/plan/entities/entity';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Hoverable entity is an element which can be hovered
 *
 * @extends {Entity}
 * @class
 */
export default class HoverableEntity extends Entity {
    static get type() {
        return 'hoverable';
    }

    static get className() {
        return 'plan-hoverable';
    }

    /**
     * Hoverable
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Search element, if element is not found then abort creating a hoverable
        this.$element = this.getEntityElement();
        this.$link = this.getLinkElement();

        // If element doesn't exist, then destroy and doesn't return anything
        if (!this.$element || !this.$element.length) {
            return this.destroy();
        }

        // Events
        this.$element.on('mouseenter', this.handleElementMouseEnter.bind(this));
        this.$element.on('mouseleave', this.handleElementMouseLeave.bind(this));
        this.$element.on('click', this.handleElementClick.bind(this));

        this.dispose.push(effect(this.handleHoveredHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleDisabledStateChange.bind(this)));
        this.dispose.push(effect(this.handleActiveStateChange.bind(this)));
        this.dispose.push(effect(this.handleHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleClickableStateChange.bind(this)));
        this.dispose.push(effect(this.handleUnknownStateChange.bind(this)));
    }

    /**
     * Set entity state styles
     *
     * @param {string} name
     * @param {*} state
     * @protected
     */
    setStateClassName(name, state) {
        this.$element.toggleClass(`plan-hoverable--${name}`, !!state);
    }

    /**
     * Returns element for this entity
     *
     * @returns {JQuery}
     * @protected
     */
    getEntityElement() {
        const data = this.data;

        const selector = String(data.ref);
        const rootSelector = String(selector).startsWith(':root ') ? ':root ' : '';
        const mainSelector = selector.replace(rootSelector, '');

        const $element = this.closest('plan').getElement(`${rootSelector} [data-hoverable="${$.escapeSelector(mainSelector)}"]`);
        $element.addClass('plan-hoverable');

        if (data.class) {
            $element.addClass(data.class);
        }

        return $element;
    }

    /**
     * Add a link inside the SVG around hoverable element,
     * it shouldn't be focusable if there is a marker
     *
     * @returns {JQuery|undefined}
     * @protected
     */
    getLinkElement() {
        const data = this.data;

        if (data.href) {
            const $element = this.$element;
            const $link = $element.is('a') ? $element : $element.find('a');

            if ($link.length) {
                return $link;
            } else {
                const isSVG = !!$element.closest('svg').length;
                const link = isSVG ? document.createElementNS('http://www.w3.org/2000/svg', 'a') : document.createElement('a');

                // We set href in `handleClickableStateChange` because it depends
                // on `clickable` state
                return $(link).attr('tabindex', '-1').insertAfter($element).append($element);
            }
        }
    }

    /**
     * Handle mouse enter event
     *
     * @param {Event} event Event
     * @protected
     */
    handleElementMouseEnter() {
        if (this.state.hoverable) {
            // Small delay because tooltip/popover jQuery plugins listen to these
            // events too and we don't want trigger PROGRAMMATIC .show() before
            // those events are handled
            requestAnimationFrame(() => {
                this.closest('item').state.hovered++;
            });
        }
    }

    /**
     * Handle mouse leave event
     *
     * @param {Event} event Event
     * @protected
     */
    handleElementMouseLeave() {
        if (this.state.hoverable) {
            this.closest('item').state.hovered--;
        }
    }

    /**
     * On touch devices ignore click if we have a marker, tooltip or popover,
     * forward event to them to handle
     *
     * @param {Event} event Event
     * @protected
     */
    handleElementClick(event) {
        if (!detect.hasHoverSupport()) {
            const item = this.closest('item');
            const marker = item.find('marker');

            if (marker) {
                marker.$element.trigger(event);
            } else {
                const popover = item.find('popover') || item.find('tooltip');
                const anchor = popover ? popover.anchor : null;

                if (anchor !== this) {
                    anchor.$element.trigger(event);
                }
            }
        }
    }

    /**
     * Update hover styles when state changes
     *
     * @protected
     */
    handleHoveredHiddenStateChange() {
        this.setStateClassName('hovered', this.state.hovered > 0 && !this.state.hidden && !this.root.state.hidden);
    }

    /**
     * Update disabled styles when state changes
     *
     * @protected
     */
    handleDisabledStateChange() {
        this.setStateClassName('disabled', !!this.state.disabled);
    }

    /**
     * Update active styles when state changes
     *
     * @protected
     */
    handleActiveStateChange() {
        this.setStateClassName('active', !!this.state.active);
    }

    /**
     * Update active styles when state changes
     *
     * @protected
     */
    handleHiddenStateChange() {
        this.setStateClassName('hidden', !!this.state.hidden || !!this.root.state.hidden);
    }

    /**
     * Update active styles when state changes
     *
     * @protected
     */
    handleClickableStateChange() {
        this.setStateClassName('clickable', !!this.state.clickable && !this.state.hidden && !this.root.state.hidden);

        if (this.$link) {
            const data = this.data;

            if (data.href && this.state.clickable) {
                this.$link.attr('href', data.href);
            } else {
                this.$link.removeAttr('href', data.href);
            }

            // Allow focusing if there is no marker
            setTimeout(() => {
                // After small delay
                const marker = this.closest('item').find('marker');
                if (!data.href || !this.state.clickable || (marker && marker.state.clickable)) {
                    // There is no link, it's not clickable or carker can be clicked -> prevent focusing hoverable
                    this.$link.attr('tabindex', '-1');
                } else {
                    this.$link.removeAttr('tabindex');
                }
            });
        }

        // On touch devices we don't trigger item click event because
        // on hoverable click we pass that event to marker if there is one
        let triggerClickEvent = true;

        if (!detect.hasHoverSupport()) {
            const marker = this.closest('item').find('marker');
            if (marker) {
                triggerClickEvent = false;
            }
        }

        // Add or remove click handler
        if (triggerClickEvent && !!this.state.clickable && !this.state.hidden && !this.root.state.hidden && !this.state.disabled) {
            const ns = this.root.ns;
            this.$element.on(`click.${ns} returnkey.${ns}`, this.handleClick.bind(this));
        } else {
            const ns = this.root.ns;
            this.$element.off(`click.${ns} returnkey.${ns}`);
        }
    }

    /**
     * Update active styles when state changes
     *
     * @protected
     */
    handleUnknownStateChange() {
        const unknownStateValues = this.getUnknownStateValues();

        for (let name in unknownStateValues) {
            this.setStateClassName(name, !!unknownStateValues[name]);
        }
    }

    /**
     * Trigger event on click
     *
     * @param {Event} event Event
     * @protected
     */
    handleClick(event) {
        this.parent.trigger('click', this, event);
    }
}
