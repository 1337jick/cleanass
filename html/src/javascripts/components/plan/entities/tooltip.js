import { effect } from 'lib/signal/signal';

import Entity from 'components/plan/entities/entity';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Tooltip entity
 *
 * If data.class is defined then classname is added to the tooltip
 * If data.visible is defined then tooltip is not shown / hidden on hover
 *
 * @extends {Entity}
 * @class
 */
export default class TooltipEntity extends Entity {
    static get type() {
        return 'tooltip';
    }

    /**
     * Tooltip
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Find anchor element
        this.anchor = this.getAnchorElement();

        // If there is no anchor/marker/hoverable, then tooltip is useless. Destroy and don't return anything
        if (!this.anchor) {
            return this.destroy();
        }

        // Create tooltip
        this.$element = this.getEntityElement();
        this.$trigger = this.$element || this.anchor.$element;

        if (!$.fn.tooltip) {
            throw new Error('Plan plugins requires Tooltip plugin, add `./components/tooltip/tooltip-lazy` to the entries.');
        }

        if (this.anchor) {
            // $.fn.tooltip has 'modifierClassName' option, but in plan it's called 'class'
            const data = this.data;
            const options = Object.assign(
                {
                    className: 'class' in data ? data.class : undefined,
                },
                data,
            );

            if (this.$element) {
                this.$element.tooltip(
                    Object.assign(
                        {
                            reference: this.anchor.$element,
                            trigger: this.anchor.$element,
                            element: this.$element,
                            strategy: 'absolute',
                        },
                        options,
                    ),
                );
            } else {
                this.$trigger.tooltip(options);
            }
        } else {
            // There is no anchor, it's not possible to position tooltip
            return this.destroy();
        }

        this.dispose.push(effect(this.handleHoveredHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleAnchorPositionChange.bind(this)));
    }

    /**
     * Force update tooltip position
     */
    updatePosition() {
        this.$trigger.tooltip('update');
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
            html = plan.renderTemplate(data.template, data);
            return $(html).appendTo(plan.$container).plugins();
        } else {
            return null;
        }
    }

    /**
     * Find anchor element for tooltip
     *
     * @returns {Entity} Element entity
     * @protected
     */
    getAnchorElement() {
        const item = this.closest('item');
        const anchor = this.data.anchor;
        let anchorEntity = null;

        if (anchor) {
            anchorEntity = item.find(anchor);

            if (!anchorEntity) {
                console.warn(`Tooltip entity anchor element "${anchor}" doesn't exist in "${ this.closest('plan').config.svg }"`);
            }
        } else {
            anchorEntity = item.find('marker') || item.find('anchor') || item.find('hoverable');

            if (!anchorEntity) {
                console.warn(`Tooltip entity anchor/marker/hoverable element "${this.data.ref}" doesn't exist in "${ this.closest('plan').config.svg }"`, this.data);
            }
        }

        return anchorEntity;
    }

    /**
     * Show / hide tooltip when state changes
     *
     * @protected
     */
    handleHoveredHiddenStateChange() {
        if (!this.state.hidden && !this.root.state.hidden) {
            this.$trigger.tooltip('enable');
        }

        if (this.data && this.data.visible) {
            // Forcee visibility
            if (!this.state.hidden && !this.root.state.hidden) {
                this.$trigger.tooltip('show');
            } else {
                this.$trigger.tooltip('hide');
            }
        } else {
            // Toggle visibility based on hover state
            if (this.state.hovered && !this.state.hidden && !this.root.state.hidden) {
                this.$trigger.tooltip('show');
            } else {
                this.$trigger.tooltip('hide');
            }
        }

        if (this.state.hidden || this.root.state.hidden) {
            this.$trigger.tooltip('disable');
        }
    }

    /**
     * Handle anchor position change, force update tooltip position
     *
     * `positioned` is incremented, we need to read this property to enable
     * `effect()` to discover that this callback depends on it
     *
     * We use if() here to prevent minification from removing it and to prevent
     * position recalculation initially, we need this only when anchor visibility
     * changes
     *
     * @protected
     */
    handleAnchorPositionChange() {
        if (this.anchor.state.positioned) {
            this.$trigger.tooltip('update');
        }
    }
}
