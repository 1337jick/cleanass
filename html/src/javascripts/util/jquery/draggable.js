import $ from 'jquery';
import createPlugin from 'jquery-plugin-generator';
import namespace from 'util/namespace';
import Speed from 'util/math/speed';

const EVENTS_START = [ 'touchstart', 'mousedown', 'pointerdown', 'MSPointerDown' ];
const EVENTS_MOVE  = [ 'touchmove', 'mousemove', 'pointermove', 'MSPointerMove' ];
const EVENTS_END   = [ 'touchend', 'mouseup', 'pointerup', 'MSPointerUp' ];

const EVENT_TYPES = {
    touchstart: 1, touchmove: 1, touchend: 1,
    mousedown: 2, mousemove: 2, mouseup: 2,
    pointerdown: 3, pointermove: 3, pointerup: 3,
    MSPointerDown: 3, MSPointerMove: 3, MSPointerUp: 3
};


/**
 * Adds drag event
 */
class Draggable {

    static get Defaults () {
        return {
            preventDefault: true,
            preventScroll: false,
            clickCancelDistance: 5,
            activationDistance: 10,
            activationDuration: 300,
            ignoreSelector: null
        };
    }

    constructor (container, opts) {
        const $container = this.$container = $(container);
        this.$scrollParent = $container.scrollParent();
        this.options     = $.extend({}, this.constructor.Defaults, opts);
        this.ns          = namespace();

        this.enabled   = true;
        this.initiated = false;
        this.moved     = false;
        this.memory    = {};
        this.speed     = new Speed([0, 0]);

        this.handleDragMove = this.handleDragMove.bind(this);

        $container.on('dragstart', this.preventElementDrag.bind(this));
        $container.on(EVENTS_START.join(' '), this.handleDragStart.bind(this));
    }

    /**
     * Prevent element dragging in firefox
     *
     * @param {object} e Event facade object
     */
    preventElementDrag (e) {
        e.preventDefault();
    }

    handleDragStart (e) {
        if (!this.enabled || this.initiated) {
            return;
        }

        if (this.options.ignoreSelector && $(e.target).closest(this.options.ignoreSelector).length) {
            return;
        }

        if (e.type === 'mousedown' || e.type === 'pointerdown') {
            if (e.which !== 1) {
                return; // Allow only left mouse button
            }
        }

        const $doc = $(document);
        const xy   = this.getInputPosition(e);
        const ns   = this.ns;

        this.initiated = EVENT_TYPES[e.type];
        this.moved     = false;
        this.startTime = performance.now();

        this.canceled = false;
        this.memory  = {};
        this.startXY = xy;
        this.lastXY  = xy;
        this.deltaXY = [0, 0];

        this.speed.reset();
        this.speed.start();

        // We can't use .on() because it doesn't work in iOS
        EVENTS_MOVE.forEach((name) => {
            document.addEventListener(name, this.handleDragMove, { passive: false });
        });

        $doc.on(EVENTS_END.join(`.${ ns } `) + `.${ ns }`, this.handleDragEnd.bind(this));
        this.$container.on(`click.${ ns }`, 'a', this.handleClick.bind(this));

        const event = $.Event('draggable:beforeStart');
        this.triggerEvent(event);

        if (event.isDefaultPrevented()) {
            this.canceled = true;
        } else {
            if (!this.options.activationDistance) {
                this.handleDragMove(e);
            }
        }
    }

    handleDragMove (e) {
        if (!this.enabled) {
            return;
        }

        const now     = performance.now();
        const xy      = this.getInputPosition(e);
        let   startXY = this.startXY;
        let   deltaXY = [xy[0] - startXY[0], xy[1] - startXY[1]];

        // We need to move at least 10 pixels to initiate
        if (!this.moved && !this.canceled) {
            const options = this.options;

            if (now - this.startXY > options.activationDuration) {
                // Reset position
                this.startTime = now;
                this.startXY = this.lastXY = startXY = xy;
                deltaXY = [0, 0];
            } else if (now - this.startXY <= options.activationDuration && (deltaXY[0] < options.activationDistance && deltaXY[1] < options.activationDistance)) {
                return;
            }

            const event = $.Event('draggable:start');
            this.triggerEvent(event);

            if (event.isDefaultPrevented()) {
                this.canceled = true;
            }
        }

        if (!this.canceled) {
            this.lastXY  = xy;
            this.deltaXY = deltaXY;
            this.moved   = true;
            this.speed.set(deltaXY);

            this.triggerEvent('draggable:move');

            if (e.type === 'touchmove' && !e.passive && this.options.preventScroll) {
                e.preventDefault();
            }
        }
    }

    handleDragEnd (event) {
        if (!this.enabled) {
            return;
        }

        // Stop speed timer
        this.speed.stop();

        // Remove event listeners, we don't need them anymore
        const $doc = $(document);
        const ns = this.ns;

        EVENTS_MOVE.forEach((name) => {
            document.removeEventListener(name, this.handleDragMove, { passive: false });
        });

        $doc.off(EVENTS_END.join(`.${ ns } `) + `.${ ns }`);

		if (this.moved && !this.canceled) {
            const xy   = this.getInputPosition(event);
            const startXY = this.startXY;
            const deltaXY = [xy[0] - startXY[0], xy[1] - startXY[1]];

            this.lastXY  = xy;
            this.deltaXY = deltaXY;

            if (this.options.preventDefault) {
                event.preventDefault();
            }

            this.triggerEvent('draggable:end');
        }

        if (this.moved && !this.canceled && this.options.preventDefault) {
            // Cancel click event
            setTimeout(() => {
                this.$container.off(`click.${ ns }`, 'a');
            }, 120);
        } else {
            this.$container.off(`click.${ ns }`, 'a');
        }

        this.memory = {};
        this.canceled = false;
        this.moved = false;
        this.initiated = false;
    }

    handleClick (event) {
        const delta = Math.max(Math.abs(this.deltaXY[0]), Math.abs(this.deltaXY[1]));

        if (delta > this.options.clickCancelDistance) {
            event.preventDefault();
            event.stopPropagation();
        }

        this.$container.off(`click.${ this.ns }`, 'a');
    }

    getInputPosition (event) {
        event = event.originalEvent ? event.originalEvent : event;

        const point = event.touches ? event.touches[0] : event;
        return point ? [ point.pageX, point.pageY ] : this.lastXY;
    }

    triggerEvent (name) {
        this.$container.triggerHandler(name, {
            xy: this.lastXY,
            startXY: this.startXY,
            deltaXY: this.deltaXY,
            memory: this.memory,
            speed: this.speed,
        });
    }
}

$.fn.draggable = createPlugin(Draggable);
