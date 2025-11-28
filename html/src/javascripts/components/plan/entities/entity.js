import { effect, signal } from 'lib/signal/signal';
import { signalObject } from 'lib/signal/signal-object';

import ParentEntity from 'components/plan/entities/entity-parent';
import DEFAULT_STATE from 'components/plan/entities/entity-state';

const DEFAULT_STATE_KEYS = Object.keys(DEFAULT_STATE);

/**
 * @typedef {import('./entity-parent.js').default} ParentEntity
 */
/**
 * Entity state
 * @typedef {import('./entity-state.js').EntityState} EntityState
 */
/**
 * Entity configuration
 * @typedef {{ref?:string, anchor?: string, placement?: string, template?: string}} EntityConfig
 */

/**
 * Configuration
 * @typedef {{$element: JQuery, data: object, state: EntityState, anchors?: EntityConfig[], hoverables?: EntityConfig[], markers?: EntityConfig[], popovers?: EntityConfig[], tooltips?: EntityConfig[]}} Config
 */

/**
 * Entity is a child/parent traversing and state management class
 * Can't be used on its own, is extended to create Item, Marker, etc.
 *
 * @see {@link html/src/javascripts/components/plan/entity-parent.js} for child / parent and traversing functionality
 * @extends {ParentEntity}
 * @class
 */
export default class Entity extends ParentEntity {
    /**
     * Entity
     * @param {Entity} parent Parent object, Entity instance
     * @param {Config} config Config
     */
    constructor(parent, config) {
        super(parent);

        /**
         * Element
         * @type {JQuery}
         */
        this.$element = config.$element;

        /**
         * Configuration
         * @type {Config}
         */
        this.config = config;

        /**
         * Data, inherited from parent
         * @type {object}
         */
        this.data = Object.assign({}, parent && parent.data, config && config.data);

        /**
         * State, inherited from parent
         * State is a signal and can be watched for changes
         * @type {EntityState}
         */
        this.state = this.getEntityState();

        /**
         * List of functions which will be called during destroy
         * @type {(() => void)[]}
         * @protected
         */
        this.dispose = [effect(this.handleHoverableStateChange.bind(this))];

        // Overwrite 'positioned' signal, it must be unique for each entity / instance
        this.state.positioned = signal(DEFAULT_STATE.positioned);
    }

    /**
     * Type getter
     * @type {string}
     */
    get type() {
        return this.constructor.type;
    }

    /**
     * Ref getter
     * @type {string}
     */
    get ref() {
        return this.data.ref;
    }

    /**
     * Destructor
     */
    destroy() {
        super.destroy();
        this.dispose.forEach((fn) => fn());
    }

    /**
     * Creates entity state object
     *
     * @protected
     */
    getEntityState() {
        return signalObject(Object.assign({}, DEFAULT_STATE), (this.parent && this.parent.state) || {}, (this.config && this.config.state) || {});
    }

    /*
     * State
     * --------------------------------------------------------------------------------------------
     */

    /**
     * On state change update hovered state value
     * @protected
     */
    handleHoverableStateChange() {
        if (!this.state.hoverable || this.state.disabled || this.state.hidden || this.root.state.hidden) {
            this.state.hovered = 0;
        }
    }

    /**
     * Returns states values which are not default ones
     * @protected
     */
    getUnknownStateValues() {
        const state = this.state;

        return Object.keys(state)
            .filter((key) => !DEFAULT_STATE_KEYS.includes(key))
            .reduce((unknownStateValues, key) => {
                unknownStateValues[key] = state[key];
                return unknownStateValues;
            }, {});
    }
}
