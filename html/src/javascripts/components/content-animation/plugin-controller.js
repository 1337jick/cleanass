import PluginBase from 'components/content-animation/plugin-base';
import 'util/jquery/find-element';

import { EVENT_CHANGE } from 'components/content-animation/constants';

/**
 * On tab and carousel change if they are attached to the same element as contentAnimation
 * then content animation automatically changes content to match
 */
export default class PluginController extends PluginBase {
    /**
     * Initialize PluginController
     */
    init() {
        this.$controller = this.$container.findElement(this.options.controllerSelector) || this.$container;
    }

    /**
     * Enable plugin
     */
    enable() {
        // Listen for other jQuery plugin events
        const plugins = this.options.controllerPlugins.split(' ');

        if (plugins.includes('tabs')) {
            this.$controller.on(`change.tabs.${this.ns}`, this.handleTabChange.bind(this));
        }
        if (plugins.includes('carousel')) {
            this.$controller.on(`change.carousel.${this.ns}`, this.handleCarouselChange.bind(this));
        }
        if (plugins.includes('mobileScrollable')) {
            this.$controller.on(`change.mobile-scrollable.${this.ns}`, this.handleMobileScrollableChange.bind(this));
        }
        if (plugins.includes('contentAnimation')) {
            this.$controller.on(`${EVENT_CHANGE}.${this.ns}`, this.handleContentAnimationChange.bind(this));
        }
    }

    /**
     * Disable plugin
     */
    disable() {
        this.$controller.off(`change.tabs.${this.ns}`).off(`change.carousel.${this.ns}`).off(`change.mobile-scrollable.${this.ns}`).off(`${EVENT_CHANGE}.${this.ns}`);
    }

    /**
     * On tab change also change content
     *
     * @param {object} event Event
     * @param {object} data Event data
     * @protected
     */
    handleTabChange(event, data) {
        if (event.namespace === 'tabs' && data && data.id) {
            this.parent.open(data.id);
        }
    }

    /**
     * On carousel change also change content
     * Carousel doesn't have ids for items, only indexes
     *
     * @param {object} event Event
     * @param {object} data Event data
     * @protected
     */
    handleCarouselChange(event, data) {
        if (event.namespace === 'carousel' && data && typeof data.index === 'number' && !isNaN(data.index)) {
            this.parent.openByIndex(data.index);
        }
    }

    /**
     * On mobileScrollable change also change content
     * Mobile scrollable doesn't have ids for items, only indexes
     *
     * @param {object} event Event
     * @param {object} data Event data
     * @protected
     */
    handleMobileScrollableChange(event, data) {
        if (event.namespace === 'mobile-scrollable' && data && typeof data.index === 'number' && !isNaN(data.index)) {
            this.parent.openByIndex(data.index);
        }
    }

    /**
     * On contentAnimation change make sure it wasn't triggered
     * by this instance of the plugin
     *
     * @param {object} event Event
     * @param {object} data Event data
     * @protected
     */
    handleContentAnimationChange(event, data) {
        const eventNamespace = EVENT_CHANGE.replace(/.*\./, '');

        // Check if target is an item of the controller, it's possible that content animation has another
        // content animation inside of it
        const $target = $(event.target);
        const isItemOfController = this.$controller.contentAnimation('hasItem', $target);

        if (isItemOfController && event.namespace === eventNamespace && data && !this.$container.is(event.currentTarget)) {
            this.parent.open(data.current.id, {
                direction: data.data.direction,
            });
        }
    }
}
