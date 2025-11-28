import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import ResponsiveComponent from 'components/responsive-component';

const EVENT_CHANGE = 'change.mobile-scrollable';
const EVENT_NEXT = 'next.mobile-scrollable';
const EVENT_PREV = 'prev.mobile-scrollable';
const EVENT_LINK = 'link.mobile-scrollable';

/**
 * Component which adds navigation counter to the .mobile-scrollable
 * and open / swap / next / previous functionality
 */
export default class MobileScrollable extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Media query for which component is enabled
            enableMq: 'sm-down',

            // CSS selector for list
            listSelector: '.mobile-scrollable',

            // CSS selector for items
            itemSelector: '.mobile-scrollable__item',

            // CSS selector for counter
            counterSelector: '.js-mobile-scrollable-counter',

            // CSS selector for Next / Previous buttons
            nextSelector: '.js-mobile-scrollable-next',
            prevSelector: '.js-mobile-scrollable-prev',
            linkSelector: '.js-mobile-scrollable-link',
        });
    }

    /**
     * Open item with animation
     *
     * @param {number} index Index
     * @protected
     */
    open(index) {
        if (this.index !== index) {
            this.index = index;
            this.isCardsProgrammatic = true;

            this.setCounter(index);
            this.handleChange();

            const $item = this.$items.eq(index);
            $item.get(0).scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center',
            });
        }
    }

    /**
     * Open item without animation
     *
     * @param {number} index Index
     * @protected
     */
    swap(index) {
        if (this.index !== index) {
            this.index = index;
            this.isCardsProgrammatic = true;

            this.setCounter(index);
            this.handleChange();

            const $item = this.$items.eq(index);
            $item.get(0).scrollIntoView({
                behavior: 'auto',
                block: 'nearest',
                inline: 'center',
            });
        }
    }

    /**
     * Scroll to next item
     */
    next() {
        const count = this.$items.length;
        const index = (this.index + 1) % count;

        this.open(index);
        this.triggerEvent(EVENT_NEXT);
    }

    /**
     * Scroll to previous item
     */
    prev() {
        const count = this.$items.length;
        const index = (this.index - 1 + count) % count;

        this.open(index);
        this.triggerEvent(EVENT_PREV);
    }

    /**
     * Returns list of items
     *
     * @returns {object} List of items
     */
    getItems() {
        return this.$items;
    }

    /**
     * Initialize components
     * Called during constructor
     *
     * @protected
     */
    init() {
        this.isCardsProgrammatic = false;

        this.$scrollable = this.$container.find(this.options.listSelector).addBack(this.options.listSelector);
        this.$items = this.$container.find(this.options.itemSelector);

        this.$counter = this.$container.findElement(this.options.counterSelector);
        this.$next = this.$container.findElement(this.options.nextSelector);
        this.$prev = this.$container.findElement(this.options.prevSelector);
        this.$links = this.$container.findElement(this.options.linkSelector);

        this.listOriginalState = {};
        this.itemsOriginalState = [];

        this.index = 0;
    }

    /**
     * Callback when component is enabled
     *
     * @protected
     */
    enable() {
        if (super.enable()) {
            this.$scrollable.on(`scroll.${this.ns}`, this.handleScroll.bind(this));
            this.$scrollable.on(`touchstart.${this.ns}`, this.handleTouchStart.bind(this));

            if (this.$next) {
                this.$next.on(`click.${this.ns} returnkey.${this.ns}`, this.next.bind(this));
            }
            if (this.$prev) {
                this.$prev.on(`click.${this.ns} returnkey.${this.ns}`, this.prev.bind(this));
            }
            if (this.$links) {
                this.$links.on(`click.${this.ns} returnkey.${this.ns}`, this.handleLinkClick.bind(this));
            }

            this.resetState();

            // Update navigation
            this.setCounter(this.index);
            this.updateNavigation();

            return true;
        }
    }

    /**
     * Callback when component is disabled
     * Also called during destroy
     *
     * @protected
     */
    disable() {
        if (super.disable()) {
            this.$scrollable.off(`.${this.ns}`);

            if (this.$next) {
                this.$next.off(`click.${this.ns} returnkey.${this.ns}`);
            }
            if (this.$prev) {
                this.$prev.off(`click.${this.ns} returnkey.${this.ns}`);
            }
            if (this.$links) {
                this.$links.off(`click.${this.ns} returnkey.${this.ns}`);
            }

            this.restoreOriginalState();
            return true;
        }
    }

    /**
     * Remove listeners, cleanup
     *
     * @protected
     */
    destroy() {
        super.destroy();
    }

    /**
     * On scroll update counter
     *
     * @protected
     */
    handleScroll() {
        // Change selected / hovered only if user used swipe
        // If scroll was triggered by .open() / .swap() then content is already scrolling
        // to correct position
        if (!this.isCardsProgrammatic) {
            const $scrollable = this.$scrollable;
            const itemCount = this.$items.length;
            const scroll = $scrollable.scrollLeft();
            const maxScroll = $scrollable.get(0).scrollWidth - $scrollable.get(0).offsetWidth;
            const index = !maxScroll ? 0 : Math.round((scroll / maxScroll) * (itemCount - 1));

            if (index !== this.index) {
                this.index = index;
                this.setCounter(index);
                this.handleChange();
            }
        }
    }

    /**
     * Handle link click, open item by index
     *
     * @param {object} event Event object
     * @proected
     */
    handleLinkClick(event) {
        const index = this.$links.index(event.currentTarget);
        this.open(index);
        this.triggerEvent(EVENT_LINK);
    }

    /**
     * On change trigger event
     *
     * @proteected
     */
    handleChange() {
        this.triggerEvent(EVENT_CHANGE);
        this.updateNavigation();
    }

    /**
     * Shows or hides next / prev buttons depending on whether there are more items
     * to which to scroll to
     *
     * @protected
     */
    updateNavigation () {
        const index = this.index;
        const itemCount = this.$items.length - 1;

        // Make invisible and impossible to tap on
        if (this.$prev) {
            this.$prev.toggleClass('is-disabled', index === 0);
        }
        if (this.$next) {
            this.$next.toggleClass('is-disabled', index === itemCount);
        }
    }

    /**
     * Trigger event
     *
     * @param {string} name Event name
     * @protected
     */
    triggerEvent(name) {
        this.$container.trigger(name, {
            index: this.index,
            count: this.$items.length,
        });
    }

    /**
     * Change counter text
     *
     * @param {number} index Index
     * @protected
     */
    setCounter(index) {
        if (this.$counter) {
            // const text = `${ index < 9 ? '0' : '' }${index + 1}`;
            const text = `${index + 1}`;
            this.$counter.text(text);
        }

        this.$items.removeClass('is-active');

        const $activeItem = this.$items.eq(index);
        $activeItem.addClass('is-active');
    }

    /**
     * User used swipe
     *
     * @protected
     */
    handleTouchStart() {
        this.isCardsProgrammatic = false;
    }

    /*
     * Reset / restore state
     * ----------------------------------------------------
     */

    /**
     * Reset state, needed if on desktop are used tabs, accordion or contentAnimation plugins
     *
     * @protected
     */
    resetState() {
        // List state
        this.listOriginalState = {
            role: this.$container.attr('role'),
        };

        this.$container.removeAttr('role');

        // Item state
        this.itemsOriginalState = this.$items.toArray().map((item) => {
            const $item = $(item);

            return {
                $item,
                ariaHidden: $item.attr('aria-hidden') === 'true',
                isHidden: $item.hasClass('is-hidden'),
                isActive: $item.hasClass('is-active'),
                role: $item.attr('role'),
            };
        });

        this.$items.removeAttr('aria-hidden').removeAttr('role').removeClass('is-active').removeClass('is-hidden');
    }

    /**
     * Reset original state before resetState was called
     *
     * @protected
     */
    restoreOriginalState() {
        this.$items.removeClass('is-active');

        if (this.listOriginalState.role) {
            this.$container.attr('role', this.listOriginalState.role);
        }

        this.itemsOriginalState.forEach((item) => {
            if (item.ariaHidden) {
                item.$item.attr('aria-hidden', true);
            }
            if (item.isActive) {
                item.$item.addClass('is-active');
            }
            if (item.isHidden) {
                item.$item.addClass('is-hidden');
            }
            if (item.role) {
                item.$item.attr('role', item.role);
            }
        });
        this.itemsOriginalState = [];
    }
}

$.fn.mobileScrollable = createPlugin(MobileScrollable, {
    api: ['open', 'swap', 'next', 'prev', 'instance', 'getItems', 'updateNavigation'],
});
