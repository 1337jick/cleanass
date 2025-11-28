import $ from 'common/jquery';

import 'util/jquery/find-element';
import 'util/template/jquery.template';
import PromiseWithResolvers from 'util/promise-with-resolvers';

import Entity from 'components/plan/entities/entity';
import ItemEntity from 'components/plan/entities/item';

import { getResource } from 'components/plan/util/get-resource';
import { objectFitToSvg } from 'components/plan/util/object-fit-to-svg';
import { signalObject } from 'lib/signal/signal-object';

import { ENABLED as DEV_TOOLS_ENABLED } from 'config/dev-tools';

/**
 * @typedef {import('./entity.js').default} Entity
 */

/**
 * @typedef {import('./entity.js').Config} Config
 */

/**
 * Plan
 *
 * @extends {Entity}
 * @class
 */
export default class PlanEntity extends Entity {
    static get type() {
        return 'plan';
    }

    /**
     * Entity item
     * @param {Entity} parent Parent object, Entity instance
     * @param {Config} config Config
     */
    constructor(parent, config) {
        super(parent, config);

        /**
         * Container element inside which to search for templates and elements
         * @type {JQuery}
         * @protected
         */
        this.$container = config.$container;

        /**
         * Container element inside which to place SVG, image, etc.
         * @type {JQuery}
         * @protected
         */
        this.$content = config.$content || this.$container;

        /**
         * Scroll indicator element
         * @type {JQuery}
         * @protected
         */
        this.$scrollIndicator = this.$container.findElement('.js-plan-mobile-scroll-indicator') || this.$container.siblings('.js-plan-mobile-scroll-indicator');

        /**
         * Show debug information
         * @type {boolean}
         * @protected
         */
        this.debug = config.debug || false;

        /**
         * Initial scroll position when plan--mobile-scroll is used
         * @type {number}
         * @protected
         */
        this.initialScrollPosition = config.scrollPosition || 0;

        /**
         * Promise which is resolved when plan is ready
         * This is used by planSync to wait for plan to be ready
         * @type {Promise<boolean>}
         */
        this.ready = PromiseWithResolvers();

        // Load SVG
        Promise.all([this.config.svg ? getResource(this.config.svg, 'svg') : Promise.resolve(null), this.config.img ? getResource(this.config.img, 'img') : Promise.resolve(null), this.config.element ? getResource(this.config.element) : Promise.resolve(null)]).then(
            this.render.bind(this),
        );
    }

    /**
     * Render plan elements
     *
     * @param {(JQuery|null)[]} elements
     * @protected
     */
    render(elements) {
        const $content = this.$content;
        const [$svg, $img, $element] = elements;
        let $planElement = $();

        if ($img) {
            if (!$content.get(0).contains($img.get(0))) {
                $('<div class="plan__layer plan__layer--image"></div>').append($img).appendTo($content);
            }
        }

        if ($element) {
            $planElement = $element;

            if (!$content.get(0).contains($element.get(0))) {
                $('<div class="plan__layer plan__layer--element"></div>').append($element).appendTo($content);
            }
        }

        if ($svg) {
            $planElement = $planElement.add($svg);

            if (!$content.get(0).contains($svg.get(0))) {
                // Get fit and position from CSS variables
                const styles = $content.css(['--plan-fit', '--plan-position']);
                const aspectRatioAttr = objectFitToSvg({
                    'object-fit': styles['--plan-fit'] || 'contain',
                    'object-position': styles['--plan-position'] || '50% 50%',
                });

                $svg.attr('preserveAspectRatio', aspectRatioAttr);

                // SVG fix classname to fix performance issues
                $svg.addClass('svg-fix');

                $('<div class="plan__layer plan__layer--svg"></div>').append($svg).appendTo($content).trigger('appear');
            }
        }

        if (!$planElement.length) {
            $planElement = $content;
        }

        // Validate that element is not empty
        if (DEV_TOOLS_ENABLED && $planElement.is(':empty')) {
            console.error('In $.fn.plan image, svg and element are empty, check config.');
        }

        // Scroll to initial position
        if (this.initialScrollPosition) {
            $content.scrollLeftInstant(this.initialScrollPosition * ($content.get(0).scrollWidth - window.innerWidth));
        }

        this.$element = $planElement;
        this.createItemEntities();
        this.ready.resolve(true);

        setTimeout(() => {
            this.$content.one('scroll', this.hideScrollIndicator.bind(this));
        }, 1000);
    }

    /**
     * Hide scroll indicator
     *
     * @protected
     */
    hideScrollIndicator() {
        this.$scrollIndicator.transition('fade-out');
    }

    /**
     * Finds and returns an element
     *
     * @param {string} selector CSS selector
     * @returns {JQuery} Element
     */
    getElement(selector) {
        if (this.$element) {
            return this.$element.findElement(selector) || this.$container.findElement(selector) || $();
        } else {
            return this.$container.findElement(selector) || $();
        }
    }

    /**
     * Create item entities
     *
     * @protected
     */
    createItemEntities() {
        const defaultConfig = this.config.config || {};
        const items = this.config.items || [];

        items.forEach((item) => {
            // Extend item configuration with default one
            Object.keys(defaultConfig).forEach((key) => {
                if (item[key] && defaultConfig[key]) {
                    item[key] = item[key].map((item) => Object.assign({}, defaultConfig[key], item));
                }
            });

            // Set item state
            item.state = signalObject(
                {
                    clickable: !!(item && item.data && item.data.href),
                },
                item.state || {}
            );

            new ItemEntity(this, item);
        });
    }

    /**
     * Render a template
     *
     * @param {string} name Template name
     * @param {object} data Data
     * @returns {string} HTML
     */
    renderTemplate(name, data) {
        const templateList = this.$container.data('plan-templates') || {};
        let $template = templateList[name];

        if (!$template) {
            $template = this.$container.find(`script[type="text/template"][data-template-name="${$.escapeSelector(name)}"]`).template();

            if ($template.length) {
                templateList[name] = $template;
                this.$container.data('plan-templates', templateList);
            } else {
                throw new Error(`Entity template "${name}" is missing`);
            }
        }

        return $template.template('compile', data);
    }
}
