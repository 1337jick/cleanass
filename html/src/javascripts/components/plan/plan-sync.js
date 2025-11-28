import { effect } from 'lib/signal/signal';

import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import DEFAULT_STATE from 'components/plan/entities/entity-state';

/**
 * @typedef {import('./entities/entity.js').default} Entity
 */

/**
 * Syncs state of two plans
 *
 * For example when item in one plan is hovered then item in second plan changes state
 * to hovered too
 */
class PlanSync {
    static get Defaults() {
        return {
            // CSS selector to find other plan with which this should be synced
            selector: null,
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$target = null;
        this.dispose = [];

        if (this.options.selector) {
            this.$target = $(this.options.selector);

            if (this.$target.length) {
                // Delay to make sure both plan plugins are initialized
                setTimeout(this.syncPlans.bind(this), 16);
            } else {
                throw new Error('planSync plugin targe element is missing');
            }
        } else {
            throw new Error('planSync plugin `selector` option is missing, add `data-plan-sync-selector="..."` attribute');
        }

        $container.on('destroyed', this.destroy.bind(this));
    }

    /**
     * Sync state of plans
     *
     * @protected
     */
    syncPlans() {
        const plansA = this.$container.plan('getAll');
        const plansB = this.$target.plan('getAll');

        if (plansA.length === plansB.length) {
            plansA.forEach((planA, index) => {
                const planB = plansB[index];

                Promise.all([planA.ready, planB.ready]).then(() => {
                    planA.findAll('item').forEach((itemA) => {
                        // Search for matching item in planB
                        if (itemA.data.ref) {
                            const itemB = planB.find(itemA.data.ref);

                            if (itemB) {
                                this.syncItems(itemA, itemB);
                            }
                        }
                    });
                });
            });
        } else {
            throw new Error("planSync can't sync plans because their plan list count doesn't match");
        }
    }

    /**
     * Sync two item state
     *
     * @param {Entity} itemA Item A
     * @param {Entity} itemB Item B
     * @protected
     */
    syncItems(itemA, itemB) {
        Object.keys(DEFAULT_STATE).forEach((property) => {
            this.dispose.push(
                effect(() => {
                    itemB.state[property] = itemA.state[property];
                }),
            );
            this.dispose.push(
                effect(() => {
                    itemA.state[property] = itemB.state[property];
                }),
            );
        });
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        this.dispose.forEach((fn) => fn());
        this.dispose = [];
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

$.fn.planSync = createPlugin(PlanSync);
