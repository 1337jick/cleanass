import $ from 'common/jquery';
import debounce from 'lodash/debounce';
import PluginBase from 'components/content-animation/plugin-base';

// CSS selector for elements on which scroll shoul be ignored
const IGNORE_SCROLL_SELECTOR = '.modal, input, textarea, select';

// Time between wheel events before changing items is allowed
const WHEEL_DEBOUNCE_TIME = 250;

// Time user can't change items after animation has started
const FREEZE_TIME = 1250;

// Distance user must drag for it to register as swipe
const TOUCH_SWIPE_DISTANCE = 0.1;

/**
 * Scroll plugin changes slide when user uses mousewheel or swipe gesture
 */
export default class PluginScroll extends PluginBase {
    /**
     * Initialize PluginScroll
     */
    init() {
        // Font size is used for line based scroll calculation
        this.fontSize = parseFloat($(document).offsetParent().css('font-size'), 10) || 16;
        this.pageSize = $(document).height();
        this.isSwiping = false;
        this.touchStartY = null;
        this.scrollFreeze = false;
        this.scrollFreezeHandle = null;
    }

    /**
     * Enable plugin
     */
    enable() {
        $(document).on(`mousewheel.${this.ns} wheel.${this.ns}`, debounce(this.handleMouseWheel.bind(this), WHEEL_DEBOUNCE_TIME, { leading: true, trailing: false }));
        $(document).on(`touchstart.${this.ns}`, this.handleTouchStart.bind(this));
        $(document).on(`touchmove.${this.ns}`, this.handleTouchMove.bind(this));
    }

    /**
     * Disable plugin
     */
    disable() {
        $(document).off(`mousewheel.${this.ns} wheel.${this.ns} touchstart.${this.ns} touchmove.${this.ns}`);
    }

    /**
     * Open next item
     */
    next() {
        const count = this.items.length;
        const nextIndex = (this.parent.getIndex() + 1) % count;

        this.parent.open(this.items[nextIndex].id, { direction: 1 });
    }

    /**
     * Open previous item
     */
    prev() {
        const count = this.items.length;
        const prevIndex = (this.parent.getIndex() + count - 1) % count;

        this.parent.open(this.items[prevIndex].id, { direction: -1 });
    }

    /**
     * When item is opened prevent
     */
    beforeOpen() {
        this.preventMouseWheel();
    }

    /**
     * Returns whether target on which event was triggered is valid
     *
     * @param {object} event Event
     * @returns {boolean} True if target is valid, otherwise false
     * @protected
     */
    isValidTarget(event) {
        const $target = $(event.target);
        const $closest = $target.closest(IGNORE_SCROLL_SELECTOR);
        const $valid = this.parent.$container.closest(IGNORE_SCROLL_SELECTOR);

        if ($closest.length && !$closest.is($valid)) {
            return false;
        } else {
            return true;
        }
    }

    /*
     * Mouse wheel
     * ------------------------------------------------------------------------
     */

    /**
     * On mousewheel change to next or previous items
     *
     * @param {object} event Event
     * @protected
     */
    handleMouseWheel(event) {
        if (this.scrollFreeze || !this.isValidTarget(event)) return;
        const delta = this.getMouseWheelDeltaY(event);

        if (delta < 0) {
            this.next();
        } else {
            this.prev();
        }
    }

    /**
     * Returns deltaY from the event
     *
     * @param {object} e Event
     * @returns {number} Delta Y
     */
    getMouseWheelDeltaY(e) {
        const event = e.originalEvent;
        let delta = 'deltaY' in event ? event.deltaY * -1 : event.wheelDeltaY;

        if (event.deltaMode === 1) {
            // Lines
            delta *= this.fontSize;
        } else if (event.deltaMode === 2) {
            // Pages
            delta *= this.pageSize;
        }

        return delta;
    }

    /**
     * Prevent mouse wheel scrolling for 1s
     * This is used to prevent instant scroll of multiple items
     *
     * @protected
     */
    preventMouseWheel() {
        if (this.scrollFreezeHandle) {
            clearTimeout(this.scrollFreezeHandle);
        }

        this.scrollFreeze = true;

        this.scrollFreezeHandle = setTimeout(() => {
            this.scrollFreeze = false;
            this.scrollFreezeHandle = null;
        }, FREEZE_TIME);
    }

    /*
     * Touch
     * ------------------------------------------------------------------------
     */

    /**
     * Touch start
     * @param {*} event
     */
    handleTouchStart(event) {
        if (this.scrollFreeze || !this.isValidTarget(event)) return;

        this.isSwiping = true;
        this.touchStartY = this.getInputPosition(event);
    }

    handleTouchMove(event) {
        if (this.scrollFreeze || !this.isSwiping) return;
        const delta = this.getInputPosition(event) - this.touchStartY;

        if (Math.abs(delta) > window.innerHeight * TOUCH_SWIPE_DISTANCE) {
            if (delta < 0) {
                this.next();
            } else {
                this.prev();
            }
        }
    }

    getInputPosition(event) {
        event = event.originalEvent ? event.originalEvent : event;

        const point = event.touches ? event.touches[0] : event;
        return point ? point.pageY : 0;
    }
}
