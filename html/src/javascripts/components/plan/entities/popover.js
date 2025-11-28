import { effect } from 'lib/signal/signal';

import Entity from 'components/plan/entities/entity';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Popover entity
 *
 * @extends {Entity}
 * @class
 */
export default class PopoverEntity extends Entity {
    static get type() {
        return 'popover';
    }

    /**
     * Popovr
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Find anchor element
        this.anchor = this.getAnchorElement();

        // If there is no anchor/marker/hoverable, then popover is useless. Destroy and don't return anything
        if (!this.anchor) {
            return this.destroy();
        }

        // Create popover
        this.$element = this.getEntityElement();
        this.$trigger = this.anchor.$element;

        if (!$.fn.popover) {
            throw new Error('Plan plugins requires Tooltip plugin, add `./components/popover/popover-lazy` to the entries.');
        }

        if (this.anchor) {
            this.$element.popover(
                Object.assign(
                    {
                        reference: this.$trigger,
                        trigger: this.$trigger,
                        element: this.$element,
                        strategy: 'absolute',
                    },
                    this.data,
                ),
            );
        } else {
            // There is no anchor, it's not possible to position popover
            return this.destroy();
        }

        this.dispose.push(effect(this.handleHoveredHiddenStateChange.bind(this)));
        this.dispose.push(effect(this.handleAnchorPositionChange.bind(this)));
    }

    /**
     * Force update tooltip position
     */
    updatePosition() {
        this.$element.popover('update');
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
        } else {
            throw new Error('Popover entity is missing a required template property');
        }

        // Render actual DOM element
        return $(html).appendTo(plan.$container).plugins();
    }

    /**
     * Find anchor element for popover
     * If 'anchor' property is not specified, then will return marker, anchor or hoverable element
     *
     * @returns {Entity} Element entity
     * @protected
     */
    getAnchorElement() {
        const item = this.closest('item');
        const anchor = this.data.anchor;
        let anchorEntity = null;

        if (anchor) {
            anchorEntity = this.closest('item').find(anchor);

            if (!anchorEntity) {
                console.warn(`Popover entity anchor element "${anchor}" doesn't exist in "${ this.closest('plan').config.svg }"`);
            }
        } else {
            anchorEntity = item.find('marker') || item.find('anchor') || item.find('hoverable');

            if (!anchorEntity) {
                console.warn(`Popover entity anchor/marker/hoverable element "${this.data.ref}" doesn't exist in "${ this.closest('plan').config.svg }"`, this.data);
            }
        }

        return anchorEntity;
    }

    /**
     * Show / hide popover when state changes
     *
     * @protected
     */
    handleHoveredHiddenStateChange() {
        if (!this.state.hidden && !this.root.state.hidden) {
            this.$element.popover('enable');
        }
        if (this.state.hovered && !this.state.hidden && !this.root.state.hidden) {
            this.$element.popover('show');
        } else {
            this.$element.popover('hide');
        }
        if (this.state.hidden || this.root.state.hidden) {
            this.$element.popover('disable');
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
            this.$element.popover('update');
        }
    }
}
