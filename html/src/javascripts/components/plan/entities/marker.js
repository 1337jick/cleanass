import escape from 'lodash/escape';

import 'util/jquery/focus-visible';
import { effect } from 'lib/signal/signal';
import { position } from 'util/position/position';

import Entity from 'components/plan/entities/entity';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Marker entity shows a marker in specific location
 *
 * @extends {Entity}
 * @class
 */
export default class MarkerEntity extends Entity {
    static get type() {
        return 'marker';
    }

    /**
     * Marker
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Search element, if element is not found then abort creating a hoverable
        this.$element = this.getEntityElement();

        // If element doesn't exist, then destroy and doesn't return anything
        if (!this.$element || !this.$element.length) {
            return this.destroy();
        }

        // Find anchor element
        this.anchor = this.getAnchorElement();

        // If there is no anchor/hoverable, then marker is useless. Destroy and don't return anything
        if (!this.anchor) {
            return this.destroy();
        }

        // Position marker relative to anchor
        this.positionFunction = position(this.$element, this.anchor.$element, {
            placement: this.data.placement || 'center',
            // @TODO Do we need any other properties?
        });

        // Events
        this.$element.on('mouseenter', this.handleElementMouseEnter.bind(this));
        this.$element.on('mouseleave', this.handleElementMouseLeave.bind(this));
        this.$element.on('focusin-visible', this.handleElementMouseEnter.bind(this));
        this.$element.on('focusout-visible', this.handleElementMouseLeave.bind(this));

        this.dispose.push(effect(this.handleHoveredHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleDisabledStateChange.bind(this)));
        this.dispose.push(effect(this.handleActiveStateChange.bind(this)));
        this.dispose.push(effect(this.handleHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleClickableStateChange.bind(this)));
        this.dispose.push(effect(this.handleUnknownStateChange.bind(this)));
    }

    /**
     * Force update marker position
     */
    updatePosition() {
        this.positionFunction.update().then(() => {
            this.state.positioned = this.state.positioned + 1;
        });
    }

    /**
     * Set entity state styles
     *
     * @param {string} name
     * @param {*} state
     * @protected
     */
    setStateClassName(name, state) {
        this.$element.toggleClass(`plan-marker--${name}`, !!state);
    }

    /**
     * Find anchor element for marker
     *
     * @returns {Entity} Anchor element entity
     * @protected
     */
    getAnchorElement() {
        const item = this.closest('item');
        const anchor = this.data.anchor || this.data.ref;
        let anchorEntity;

        if (anchor) {
            anchorEntity =  item.find({ type: 'anchor', ref: anchor }) || item.find(anchor);

            if (!anchorEntity) {
                console.warn(`Marker entity anchor element "${anchor}" doesn't exist in "${ this.closest('plan').config.svg }"`, this.data);
            }
        } else {
            anchorEntity = item.find('anchor') || item.find('hoverable');

            if (!anchorEntity) {
                console.warn(`Marker entity anchor/hoverable element "${this.data.ref}" doesn't exist in "${ this.closest('plan').config.svg }"`, this.data);
            }
        }

        return anchorEntity;
    }

    /**
     * Renders and returns element for this entity
     *
     * @returns {JQuery}
     * @protected
     */
    getEntityElement() {
        const plan = this.closest('plan');
        const data = this.data;

        let html;

        if (data.template) {
            // Create from template
            html = plan.renderTemplate(
                data.template,
                Object.assign({}, data, {
                    stateClass: this.getStateClassName()
                }),
            );
        } else {
            // Create
            const tagName = data.href ? 'a' : 'div';
            const text = data.title || data.nr || '';

            // `href` attribute is added in `handleClickableStateChange` because
            // it depends on clickable state
            html = `
                <${tagName} class="plan-marker ${data.class || ''} ${this.getStateClassName()}">
                    <div class="plan-marker__content">
                        <div class="plan-marker__text leading-trim">${escape(text)}</div>
                    </div>
                </${tagName}>
            `;
        }

        // Render actual DOM element
        return $(html).appendTo(plan.$container).plugins();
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

        if (!this.state.hidden && !this.root.state.hidden) {
            // Force update position, it's an async operation
            this.updatePosition();
        }
    }

    /**
     * Update active styles when state changes
     *
     * @protected
     */
    handleClickableStateChange() {
        this.setStateClassName('clickable', !!this.state.clickable && !this.state.hidden && !this.root.state.hidden);

        if (this.data.href && this.state.clickable) {
            this.$element.attr('href', this.data.href);
        } else {
            this.$element.removeAttr('href');
        }

        // Add or remove click handler
        if (!!this.state.clickable && !this.state.hidden && !this.root.state.hidden && !this.state.disabled) {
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
     * Returns complete state classname
     *
     * Used when rendering a marker initially and logic is duplicate
     * of handle...Change to prevent content flashing
     *
     * @returns {string} State classname
     * @protected
     */
    getStateClassName() {
        const state = this.state;
        const isHidden = state.hidden || this.root.state.hidden;
        const unknownStateValues = this.getUnknownStateValues();
        const classNames = [
            state.hovered && !isHidden && 'plan-marker--hovered',
            state.disabled && 'plan-marker--disabled',
            state.active && 'plan-marker--active',
            isHidden && 'plan-marker--hidden',
            state.clickable && !isHidden && 'plan-marker--clickable',
        ];

        for (let name in unknownStateValues) {
            if (unknownStateValues[name]) {
                classNames.push(`plan-marker--${name}`);
            }
        }

        return classNames
            .filter((className) => !!className)
            .join(' ');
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
