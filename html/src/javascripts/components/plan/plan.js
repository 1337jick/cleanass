import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import namespace from 'util/namespace';

import { EVENT_OPEN, EVENT_CLOSE } from 'components/content-animation/constants';

import PlanEntity from 'components/plan/entities/plan';
import 'components/plan/plan-sync';
import 'components/plan/plan-filters';

/**
 * @typedef {import('./entities/plan.js').default} PlanEntity
 */

/**
 * Plan component
 */
class Plan {
    static get Defaults() {
        return {
            // Data
            plans: [],

            // CSS selector for element where to insert plans, if element
            // is not found then container is used
            contentSelector: '.js-plan-content',

            // Debug
            debug: false,
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$content = $container.findElement(this.options.contentSelector) || $container;
        this.ns = namespace();

        this.isContentAnimation = this.$content.hasClass('content-animation');
        this.plans = [];

        // Add all plans
        this.options.plans.forEach(this.add.bind(this));

        // Clean up
        $container.on('destroyed', this.destroy.bind(this));

        // Add listeners for content animation
        if (this.isContentAnimation) {
            this.$content.on(EVENT_OPEN, this.handlePlanShow.bind(this));
            this.$content.on(EVENT_CLOSE, this.handlePlanHide.bind(this));
        }
    }

    /**
     * Add plan
     *
     * @param {object} data Plan data
     */
    add(data) {
        let $content = this.$content;
        const index = this.plans.length;

        if (this.isContentAnimation) {
            const $item = $(`<div
                data-content-animation-item="${ index }"
                class="plan ui-background ${ index === 0 ? '' : 'is-hidden' }"
                aria-hidden="${ index === 0 ? 'false' : 'true' }"
            />`);

            $content.append($item);
            $content = $item;
        }

        const planConfig = Object.assign(
            {
                $container: this.$container,
                $content: $content,
                debug: this.options.debug,
            },
            data,
        );

        // Create and add plan
        const plan = new PlanEntity(null /* parent */, planConfig);
        this.plans.push(plan);

        if (this.isContentAnimation && index > 0) {
            plan.state.hidden = true;
        }
    }

    /**
     * Returns plan entity by index
     *
     * @param {number} index Index
     * @returns {PlanEntity} Plan entity
     */
    get(index) {
        return this.plans[index];
    }

    /**
     * Returns all plan list
     *
     * @returns {PlanEntity[]} Plan list
     */
    getAll() {
        return this.plans;
    }

    /**
     * Destructor
     * Remove global event listeners, cancel timers
     *
     * @protected
     */
    destroy() {
        this.plans.forEach((plan) => plan.destroy());
        this.plans = [];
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

    /**
     * When plan is shown show all entities
     *
     * @param {Event} _event Event
     * @param {object} data Event data
     * @param {object} data.current Current content animation item
     * @param {number} data.current.index Current content animation item index
     * @protected
     */
    handlePlanShow (_event, { current }) {
        this.plans[current.index].state.hidden = false;
    }

    /**
     * When plan is shown show all entities
     *
     * @param {Event} _event Event
     * @param {object} data Event data
     * @param {object} data.current Current content animation item
     * @param {number} data.current.index Current content animation item index
     * @protected
     */
    handlePlanHide (_event, { current }) {
        this.plans[current.index].state.hidden = true;
    }

}

$.fn.plan = createPlugin(Plan);
