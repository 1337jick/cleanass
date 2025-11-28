import { effect, signal } from 'lib/signal/signal';
import { signalObject } from 'lib/signal/signal-object';

import DEFAULT_STATE from 'components/plan/entities/entity-state';

import Entity from 'components/plan/entities/entity';
import AnchorEntity from 'components/plan/entities/anchor';
import HoverableEntity from 'components/plan/entities/hoverable';
import MarkerEntity from 'components/plan/entities/marker';
import PopoverEntity from 'components/plan/entities/popover';
import TooltipEntity from 'components/plan/entities/tooltip';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').EntityConfig} EntityConfig
 */

/**
 * Reference
 * @typedef {{type: 'anchor' | 'hoverable' | '', ref: string}} Reg
 */

/**
 * Item entity is a parent entity for specific data item
 * It doesn't map to any actual HTML element
 *
 * @extends {Entity}
 * @class
 */
export default class ItemEntity extends Entity {
    static get type() {
        return 'item';
    }

    /**
     * Item
     * @param {Entity} parent Parent object, Entity instance
     * @param {EntityConfig} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        // Don't inherit hidden state
        this.state.hidden = signal(this.state.hidden);

        // Clickable state depends on item data href if it wasn't defined in data-plan-plans
        if (!('clickable' in config.state) && config.data.href) {
            this.state.clickable = true;
        }

        // By default items are hoverable
        if (!('hoverable' in config.state)) {
            this.state.hoverable = true;
        }

        /**
         * Reference list
         * @type {Ref[]}
         * @protected
         */
        this.refs = this.getRefsFromConfig();

        this.createEntities();

        // Events
        this.dispose.push(effect(this.handleHoveredHiddenStateChange.bind(this)));
    }

    /**
     * Creates entity state object
     * Overwrites Enitity function because state shouldn't be inheirted from parent (Plan)
     *
     * @protected
     */
    getEntityState() {
        return signalObject(Object.assign({}, DEFAULT_STATE), (this.config && this.config.state) || {});
    }

    /**
     * Returns all refs from config
     *
     * @returns {Ref[]}
     * @protected
     */
    getRefsFromConfig() {
        const config = this.config;
        const refsMap = {}; // to prevent duplicates

        return Object.keys(config)
            .filter((key) => key !== 'state')
            .reduce((refs, key) => {
                const items = Array.isArray(config[key]) ? config[key] : [config[key]];
                return items.reduce((refs, item) => {
                    if (item.ref) {
                        const type = key === 'anchors' ? 'anchor' : key === 'hoverables' ? 'hoverable' : '';
                        const refsMapId = type + item.ref;

                        if (!(refsMapId in refsMap)) {
                            refsMap[refsMapId] = true;
                            refs.push({ ref: item.ref, type });
                        }
                    } else if (item.anchor && !(`hoverable${item.anchor}` in refsMap)) {
                        // Add anchor, but only if hoverable already doesn't exist, because
                        // when using anchor: '...' it can reference hoverable
                        const type = 'anchor';
                        const refsMapId = type + item.anchor;

                        if (!(refsMapId in refsMap)) {
                            refsMap[refsMapId] = true;
                            refs.push({ ref: item.anchor, type });
                        }
                    }
                    return refs;
                }, refs);
            }, []);
    }

    /**
     * Create entities from data
     *
     * @protected
     */
    createEntities() {
        const config = this.config;

        // Create hoverables which are defined in config
        if (config.hoverables) {
            config.hoverables.forEach((item) => {
                if (item.ref) {
                    new HoverableEntity(this, {
                        data: Object.assign({}, this.data, item),
                        state: this.state,
                    });
                }
            });
        }

        // Create all hoverables and anchors using all defined refs in config
        // but only those which are not already defined explicity in 'hoverables'
        // and 'anchors'
        this.refs.forEach((ref) => {
            // Try to create hoverable
            if (!ref.type || ref.type === 'hoverable') {
                const exists = !!this.find({ ref: ref.ref, type: 'hoverable' });
                if (!exists) {
                    new HoverableEntity(this, {
                        data: Object.assign({}, this.data, {
                            ref: ref.ref,
                        }),
                        state: this.state,
                    });
                }
            }

            // Try to create anchor
            if (!ref.type || ref.type === 'anchor') {
                const exists = !!this.find({ ref: ref.ref, type: 'anchor' });
                if (!exists) {
                    new AnchorEntity(this, {
                        data: Object.assign({}, this.data, {
                            ref: ref.ref,
                        }),
                        state: this.state,
                    });
                }
            }
        });

        // Create anchors which are defined in config
        if (config.anchors) {
            config.anchors.forEach((item) => {
                if (item.ref) {
                    new AnchorEntity(this, {
                        data: Object.assign({}, this.data, item),
                        state: this.state,
                    });
                }
            });
        }

        // Create markers which are defined in config
        if (config.markers) {
            config.markers.forEach((item) => {
                new MarkerEntity(this, {
                    data: Object.assign({}, this.data, item),
                    state: this.state,
                });
            });
        }

        // Create popovers which are defined in config
        if (config.popovers) {
            config.popovers.forEach((item) => {
                new PopoverEntity(this, {
                    data: Object.assign({}, this.data, item),
                    state: this.state,
                });
            });
        }

        // Create tooltips which are defined in config
        if (config.tooltips) {
            config.tooltips.forEach((item) => {
                new TooltipEntity(this, {
                    data: Object.assign({}, this.data, item),
                    state: this.state,
                });
            });
        }

        // Output warning messages about typos
        if (this.root.config.debug) {
            const invalidKeys = Object.keys(config).filter((key) => !['data', 'state', 'hoverables', 'anchors', 'markers', 'popovers', 'tooltips'].includes(key));

            if (invalidKeys.length > 0) {
                console.warn(`[PlanItem entity] Invalid keys in config for item "${this.data.ref}"\n\tInvalid keys:`, invalidKeys, '\n\tConfig:', config);
            }
        }
    }

    /**
     * On state change trigger events
     *
     * @protected
     */
    handleHoveredHiddenStateChange () {
        if (this.state.hovered && !this.state.hidden && !this.root.state.hidden) {
            this.trigger('hover');
        } else {
            this.trigger('unhover');
        }
    }

    /**
     * Trigger event which other plugins can listen to
     * 
     * @param {string} type Event type
     * @param {Object} [target] Event target
     * @param {Object} [originalEvent] Original event
     */
    trigger (type, target = this, originalEvent = null) {
        this.root.$content.trigger(type, {
            originalEvent: originalEvent,
            type: type,
            target: target,
            currentTarget: this,
        });
    }
}
