import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import debounce from 'lodash/debounce';

import 'util/jquery/serializeobject';
import { matchValues } from 'components/plan/util/filter';

/**
 * @typedef {import('./entities/plan.js').default} PlanEntity
 */

/**
 * Show / hide items depending if they match filters
 */
class PlanFilters {
    static get Defaults() {
        return {
            // CSS selector for filters, will search inside the plugin element
            // Can be prefixed with `:root ` to search for element in whole document
            filterSelector: '.js-plan-filters',

            // Which state property to change
            // Either a string with property name or space separated list of property names
            // Possible values: clickable, hoverable, hidden, disabled, active
            state: 'hidden',
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$filters = $container.findElement(this.options.filterSelector);

        // Wait till plan is actually loaded
        this.$container.plan('ready').then(() => {
            this.$filters.on('input change', debounce(this.update.bind(this), 250));
            this.$filters.on('change', 'input[type="checkbox"], input[type="radio"]', debounce(this.update.bind(this), 16));

            // Get all plans and update state when plans are ready
            this.getPlans().forEach((plan) => {
                plan.ready.then(this.update.bind(this));
            });
        });
    }

    /**
     * Returns plan list
     *
     * @returns {PlanEntity[]} Plan list
     */
    getPlans () {
        return this.$container.plan('getAll');
    }

    /**
     * Update plan state
     *
     * @protected
     */
    update () {
        const stateProperties = this.options.state.split(' ');
        const values = this.$filters.serializeObject();
        const plans = this.getPlans();
        const items = plans.reduce((items, plan) => {
            return items.concat(plan.findAll('item'));
        }, []);

        items.forEach((item) => {
            const matches = !item.data || matchValues(values, item.data);

            stateProperties.forEach((stateProperty) => {
                let state = matches;

                if (stateProperty === 'hidden' || stateProperty === 'disabled') {
                    // Reverse for hidden and disabled because if it matches
                    // then instead of hiding it, it should be shown
                    state = !state;
                }

                item.state[stateProperty] = state;
            });
        });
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

$.fn.planFilters = createPlugin(PlanFilters);
