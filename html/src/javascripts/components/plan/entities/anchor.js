import Entity from 'components/plan/entities/entity';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Anchor entity is an element relative to which other element can be positioned
 *
 * @extends {Entity}
 * @class
 */
export default class AnchorEntity extends Entity {
    static get type() {
        return 'anchor';
    }

    /**
     * Anchor
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Search element, if element is not found then abort creating a hoverable
        const selector = String(this.data.ref);
        const rootSelector = String(selector).startsWith(':root ') ? ':root ' : '';
        const mainSelector = selector.replace(rootSelector, '');

        this.$element = this.closest('plan').getElement(`${rootSelector} [data-anchor="${$.escapeSelector(mainSelector)}"]`);

        if (!this.$element.length) {
            return this.destroy();
        }
    }
}
