/* global process */
import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import debounce from 'lodash/debounce';
import LocomotiveScroll from 'lib/locomotive-scroll/src/locomotive-scroll';
import 'util/jquery/inview';
import 'util/jquery/scroll-parent';
import 'util/jquery/is-valid-selector';
import detect from 'util/detect';
import namespace from 'util/namespace';
import clamp from 'util/math/clamp';
import 'util/jquery/destroyed';
import uiEventQueue from 'util/parallax/queue';
import overwriteLocomotiveScrollResize from 'components/smooth-scroll/overwrite-locomotive-resize';
import { getElementScrollPosition } from 'util/css/get-element-scroll-position';
import size from 'util/viewport-size';
import isValidSelector from 'util/jquery/is-valid-selector';

import USE_CUSTOM_SCROLLER from 'components/smooth-scroll/use-smooth-scroll';

import { SCROLL_LERP, GRAVITY_WELL_LERP_MIN, GRAVITY_WELL_DELTA_MULTIPLIER, GRAVITY_WELL_VH_DISTANCE, SCROLL_SNAP_DEBUG } from 'config/smooth-scroll';

// Keyboard key codes
const KEY_END = 35;
const KEY_HOME = 36;
const KEY_ARROW_UP = 38;
const KEY_ARROW_DOWN = 40;
const KEY_TAB = 9;

/**
 * Scroller is a component, which on non-touch devices replaces native content
 * scroll with smooth custom scroll
 *
 * Public methods:
 *   - scrollTo(scroll)
 *       Scroll to position
 *
 *   - scrollToElement(element, [offset=0])
 *       Scroll to element
 *
 *   - scrollTop()
 *       Returns scroll position
 *
 * @class Scroller
 */
export default class SmoothScroller {
    constructor($container) {
        // Hash link click
        $(document).on(`click.${this.ns}`, 'a[href*="#"]', this.handleHashLinkClick.bind(this));

        if (!USE_CUSTOM_SCROLLER) {
            $('html').addClass('no-scroll-smooth');
            this.scrollToHash();
            return this;
        } else {
            $('html').removeClass('no-scroll-smooth');
        }

        this.$container = $container;
        this.$content = null;
        this.$contentScrollParent = null; // Element which has scrollbars
        this.overwriteDestroy = null;
        this.custom = false; // custom scroll is being used
        this.contentQueue = []; // List of scrollable contents
        this.lastScrollPosition = null; // Last know scroll position
        this.ns = namespace();
        this.scrolledToHash = null; // Hash to which we already scrolled
        this.snapPoints = [];

        // Gravity wells
        this.gravityWells = [];
        this.updateGravityWells = this.updateGravityWells.bind(this);
        this.updateSnapPoints = this.updateSnapPoints.bind(this);

        // Element which will be used to save scroller instance
        const $scrollable = (this.$scrollable = $container.is('html, body') ? $(window) : $container);
        $scrollable.data('smooth-scroll', this);

        // Set content
        const $content = $container.find('.js-page-content-wrapper').eq(0);
        this.setScrollableContent($content);

        // When scrollable content becomes visible initialize it
        if ($scrollable.get(0) === window) {
            requestAnimationFrame(() => {
                this.init();
            });
        } else {
            $scrollable.inview({ destroyOnEnter: true, enter: this.init.bind(this) });
        }

        // Update when images are loaded since they can change size
        this.updateDebounced = debounce(this.update.bind(this), 60);

        $container.on('appear', this.updateDebounced);

        // 'load' event doesn't bubble, use capture
        $container.get(0).addEventListener('load', this.handleLoadEvent.bind(this), true);

        // Prevent content scrolling when using arrows keys and user has input focused
        $(document).on(`keydown.${this.ns}`, 'input:not([type="button"]), textarea, select', this.handleKeyDownEvent.bind(this)).on(`keyup.${this.ns}`, 'input:not([type="button"]), textarea, select', this.handleKeyUpEvent.bind(this));

        // Clean up global events on destruction
        $container.on('destroyed', this.destroy.bind(this));

        // Update when fonts are loaded since they can cause layout shift
        if ($.fontsready && $.fontsready.then) {
            $.fontsready.then(this.updateDebounced);
        }
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        $(document).off(`.${this.ns}`);
    }

    /**
     * Initialize
     *
     * @protected
     */
    init() {
        // Observe for 1 second to make sure scroll position is not corrupted
        const interval = setInterval(this.fixScrollPosition.bind(this, true), 16);
        setTimeout(() => clearInterval(interval), 1000);

        this.scrollToHash();

        // On hash change (user enters hash into the browser URL)
        // scroll to element
        window.addEventListener('hashchange', () => {
            if (document.location.hash && document.location.hash !== '#') {
                this.fixScrollPosition(true);
            }
        });
    }

    /**
     * Fix scroll position
     *
     * @protected
     */
    fixScrollPosition(updateCustomScroll) {
        const scroll = $(window).scrollTopOriginal();

        if (scroll) {
            $(window).scrollTopOriginal(0);

            if (updateCustomScroll) {
                $(window).scrollTop(scroll);
            }

            if (this.scroller) {
                // Running queue triggers resize
                uiEventQueue.run();
            }
        }
    }

    /**
     * Returns scrollable content
     *
     * @return {JQuery} Content element
     */
    getScrollableContent() {
        return this.$content;
    }

    /**
     * Returns true if element is scrollable element associated with smooth scroll
     *
     * @param {JQuery} $element Element
     * @returns {boolean}
     */
    isScrollableContent($element) {
        if (!$element) {
            return true;
        } else {
            const $parent = this.$contentScrollParent;

            if (this.$content && this.$content.is($element)) {
                return true;
            }

            if ($parent) {
                if ($parent.is(window)) {
                    if ($element[0] === window || $element[0] === document.body || $element[0] === document.documentElement) {
                        return true;
                    } else {
                        return false;
                    }
                } else {
                    return $parent.is($element);
                }
            } else {
                return false;
            }
        }
    }

    /**
     * Remove content from being scrollable
     *
     * @param {object} $content Content element
     */
    unsetScrollableContent($content) {
        if (USE_CUSTOM_SCROLLER) {
            if ($content && $content.length) {
                const queue = this.contentQueue;
                const index = queue.indexOf($content ? $content.get(0) : null);

                if (index !== -1) {
                    if ($content && this.$content && this.$content.length && this.$content.is($content)) {
                        if (queue.length > 1) {
                            const $nextContent = $(queue[queue.length - 2]);
                            queue.splice(queue.length - 1, 1);
                            this.setScrollableContent($nextContent);
                        } else {
                            this.contentQueue = [];
                            this.setScrollableContent(null);
                        }
                    }

                    // Remove from queue
                    queue.splice(index, 1);
                }
            }
        }
    }

    /**
     * Create scroller instance
     * If to the element was already attached a scroller instance, then it's re-used
     *
     * @param {HTMLElement} element Element
     * @returns {LocomotiveScroll} Scroller
     * @protected
     */
    createScroller(element) {
        const scroller = element.scroller;

        if (scroller) {
            // Re-use existing scroller
            return scroller;
        } else {
            // Create a new scroller
            element.scroller = new LocomotiveScroll({
                lerp: SCROLL_LERP,
                el: element,
                smooth: true,
                smartphone: {
                    smooth: true,
                },
                tablet: {
                    breakpoint: 768,
                },
            });

            element.scroller.on('call', function (fn, event, data) {
                if (fn in $.smoothScrollCall && $.smoothScrollCall[fn]) {
                    $.smoothScrollCall[fn](event, data);
                }
            });

            $(element).on('destroyed', () => {
                const smoothClass = element.scroller.smoothClass;

                this.stopScroller(element.scroller);
                element.scroller.destroy();
                element.scroller = null;

                // We destroyed old scroller, but that removes class which is needed
                // for new scroller
                $('html').addClass(smoothClass);
            });

            return element.scroller;
        }
    }

    /**
     * Stop scroller
     * @param {*} scroller
     * @protected
     */
    stopScroller (scroller) {
        scroller.stop();

        // Stop smooth scrolling, otherwise it sometimes bugs out and continuously
        // keeps applying styles
        if (scroller.scroll.stopScrolling) {
            scroller.scroll.stopScrolling();
        }
    }

    /**
     * Change scrollable content
     *
     * @param {object} $content Content element
     */
    setScrollableContent($content, { autoScroll } = { autoScroll: true }) {
        if (USE_CUSTOM_SCROLLER) {
            this.lastScrollPosition = null;

            const $prevContent = this.$content;

            if ($content && $content.length) {
                const queue = this.contentQueue;
                const index = queue.indexOf($content.get(0));

                if (index !== -1) {
                    queue.splice(index + 1);
                } else {
                    queue.push($content.get(0));
                }
            }

            if (!$prevContent || !$prevContent.is($content)) {
                if ($prevContent && $prevContent.length) {
                    // Save previous scroll position, this is needed to make sure scrollTop()
                    // returns saved position after scrollable content is changed to prevent
                    // sudden scroll position change
                    $prevContent.data('smooth-scroll-last-scroll', this.scrollTop());
                    this.$contentScrollParent.data('smooth-scroll-last-scroll', this.scrollTop());
                }

                this.$content = $content;
                this.$contentScrollParent = $content ? $content.scrollParent() : null;

                if (this.overwriteDestroy) {
                    this.overwriteDestroy();
                    this.overwriteDestroy = null;
                }

                if (this.scroller) {
                    this.stopScroller(this.scroller);
                    this.scroller = null;

                    if (this.$content) {
                        this.$content.off(`delta.${this.ns}`);
                    }
                }

                if ($content && $content.length) {
                    this.custom = true;
                    this.scroller = this.createScroller(this.$content.get(0));

                    // Get list of gravity wells and snap points
                    uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateGravityWells);
                    uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateSnapPoints);

                    this.gravityWells = this.getGravityWells();
                    this.setScrollSnapPoints($content.data('snapPoints') || this.getSnapPoints());
                    this.updateGravityWells();

                    // Overwrite resize to use uiEventQueue instead of resize listener
                    this.overwriteDestroy = overwriteLocomotiveScrollResize(this.scroller);

                    // Disable scroller, re-enabling in a moment
                    // This is needed to prevent an issue where if scroller is created while mouse is scrolling
                    // it will bug out
                    this.scroller.stop();

                    // Firefox fix
                    if (detect.isMac() && detect.isFirefox() && !this.scroller.scroll.vs.options.mouseMultiplierOverwritten) {
                        this.scroller.scroll.vs.options.mouseMultiplierOverwritten = true;
                        this.scroller.scroll.vs.options.mouseMultiplier *= 1 / 0.4;
                    }

                    // Restore scroll
                    const prevScroll = $content.data('smooth-scroll-last-scroll');

                    if (prevScroll) {
                        $content.data('smooth-scroll-last-scroll', null);
                        $content.scrollParent().scrollTop(prevScroll);
                    }

                    this.scroller.on('scroll', this.handleScroll.bind(this));
                    this.$content.on(`delta.${this.ns}`, this.updateGravityWellDelta.bind(this));
                    this.$content.on(`delta.${this.ns}`, debounce(this.snapToSection.bind(this), 250));

                    requestAnimationFrame(() => {
                        // Re-enabling scroll
                        if (!this.disabled && this.scroller) {
                            this.scroller.start();
                            this.handleScroll(true);
                        }
                    });
                } else {
                    uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateGravityWells);
                    uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateSnapPoints);

                    this.custom = false;
                    this.gravityWells = [];
                    this.setScrollSnapPoints([]);
                }
            }
        } else {
            this.custom = false;
        }

        // Scroll to element
        if ($content && $content.length && autoScroll) {
            this.scrollToHash();
        }
    }

    /**
     * Scroll to element by hash
     * @param {boolean} isNewPage if new page has been loaded in html/src/javascripts/components/ajax-page-loader/plugins/js-plugins.js
     * @protected
     */
    scrollToHash(isNewPage) {
        const hash = document.location.hash;
        const $target = isValidSelector(hash) ? $(hash) : $();

        if ($target.length) {
            // Make sure target is actually reachable
            const isValidTarget = $target.css('display') !== 'none' && !$target.is('.modal') && $target.css('position') !== 'fixed';

            if (isValidTarget) {
                if (!USE_CUSTOM_SCROLLER) {
                    if (hash && this.scrolledToHash !== hash) {
                        this.scrolledToHash = hash;
                        $(window).scrollToElement($target, 0, false);
                    }
                } else {
                    this.fixScrollPosition(false);

                    if (hash && (isNewPage || this.scrolledToHash !== hash)) {
                        // Wait till JS plugins are initialized
                        setTimeout(() => {
                            this.scrolledToHash = hash;
                            this.scrollToElement($target, 0, false);
                        }, 16);
                    }
                }
            }
        }
    }

    /**
     * Disable content scrolling
     *
     * @param {boolean} disabled New state
     */
    setDisabled(disabled) {
        this.disabled = !!disabled;

        if (this.custom && this.scroller) {
            if (disabled) {
                this.stopScroller(this.scroller);
            } else {
                this.scroller.start();
            }
        }
    }

    /**
     * Set scroll multiplier
     *
     * @param {number} [multiplier] Scroll multiplier, 1 - default scroll speed
     */
    setScrollMultiplier(multiplier = 1, forceScrollPosition = null) {
        if (this.scroller) {
            const scroller = this.scroller;
            const virtualscroll = scroller.scroll.vs;

            let initialMultipliers = this.initialScrollMultipliers;

            if (!initialMultipliers) {
                this.initialScrollMultipliers = initialMultipliers = $.extend({}, virtualscroll.options);
            }

            $.extend(virtualscroll.options, {
                mouseMultiplier: initialMultipliers.mouseMultiplier * multiplier,
                touchMultiplier: initialMultipliers.touchMultiplier * multiplier,
            });

            // Hack to prevent overscrolling over the content
            if (multiplier !== 1) {
                const scrollPosition = forceScrollPosition !== null ? forceScrollPosition : this.scrollTop();
                scroller.scroll.instance.delta.y = scrollPosition;
                scroller.scroll.instance.scroll.y = scrollPosition;

                // Prevent scroller from responding to scrol for a moment to prevent inertia from scrolling
                // intro the content
                scroller.scroll.stop = true;

                requestAnimationFrame(() => {
                    scroller.scroll.stop = false;
                });
            }

            // Fix scrollbar UI not being updated correctly
            // Running queue triggers resize
            uiEventQueue.run();
        }
    }

    /*
     * Scrolling
     * ------------------------------------------------------------------------
     */

    /**
     * On hash link click go to the position
     *
     * @param {object} event Event
     * @protected
     */
    handleHashLinkClick(event) {
        if (!event.isDefaultPrevented()) {
            const hash = $(event.target).closest('a').attr('href').replace(/.*#/, '');

            if (hash && isValidSelector('#' + hash)) {
                const $target = $('#' + hash);

                // We check for fixed position to ignore modals
                if ($target && $target.length && $target.css('position') !== 'fixed') {
                    event.preventDefault();

                    if (USE_CUSTOM_SCROLLER) {
                        this.$content.scrollToElement($target);
                    } else {
                        $(window).scrollToElement($target);
                    }
                }
            }
        }
    }

    /**
     * Scroll to specific position
     *
     * @param {number} scroll Scroll position
     */
    scrollTo(scrollPosition) {
        if (this.scroller) {
            if (!this.disabled) {
                this.scroller.scrollTo(scrollPosition);
            }
        } else {
            $(window).scrollTopOriginal(scrollPosition);
        }
    }

    /**
     * Scroll to specific element
     *
     * @param {object} $element Element which to scroll to
     * @param {number} [offset=0] Element offset from the viewport
     * @param {boolean} [animated=true] Animate scroll
     */
    scrollToElement($element, offset = 0, animated = true) {
        if ($element.length) {
            const scrollTop = getElementScrollPosition($element, offset);

            if (animated) {
                this.scrollTo(scrollTop);
            } else {
                this.scrollTop(scrollTop);
            }
        }
    }

    /**
     * Returns current scroll position
     *
     * @returns {number} Current scroll position
     */
    scrollTop(value, $element = null) {
        // Make sure we are getting / setting scroll position for right element
        if (!$element || this.isScrollableContent($element)) {
            if (typeof value === 'number') {
                if (!this.disabled) {
                    value = Math.max(value, 0);

                    this.scroller.setScroll(0, value);
                    this.scroller.scroll.checkScroll(true);

                    // Scroll event is not normally triggered, so we trigger it manually
                    this.$content.trigger('scroll', { custom: true });
                }
                return this;
            } else if (this.scroller) {
                return this.scroller.scroll.instance.scroll.y;
            }
        }

        return 0;
    }

    /**
     * Update scroller
     */
    update() {
        if (this.scroller && !this.disabled) {
            // Running queue triggers resize
            uiEventQueue.run();
            this.fixOverScroll();
        }
    }

    /**
     * Update scroll position so that it doesn't show area outside the page
     * For example if user has scrolled to the bottom and content size becomes smaller
     *
     * @protected
     */
    fixOverScroll() {
        const scroll = this.scroller.scroll;

        if (scroll.instance.scroll.y > scroll.instance.limit) {
            // Overscroll, user can see white space after the content
            if (!this.scroller.scroll.isScrolling) {
                this.scrollTo(scroll.instance.limit);
            } else {
                // Try again later
                requestAnimationFrame(this.fixOverScroll.bind(this));
            }
        }
    }

    /**
     * On scroll trigger 'scroll' event which other plugins can listen to
     *
     * @protected
     */
    handleScroll(force = false) {
        const scroll = this.scrollTop();

        this.updateGravityWellLerp(scroll);

        if (process.env.NODE_ENV === 'development') {
            this.updateDebug(scroll);
        }

        // Trigger scroll only if scroll position actually changed
        if (!this.disabled && (force === true || this.lastScrollPosition !== scroll)) {
            this.lastScrollPosition = scroll;
            this.$content.trigger('scroll', { custom: true });
        }
    }

    /**
     * Handle image load event
     *
     * @param {Event} event Event
     * @protected
     */
    handleLoadEvent(event) {
        if ($(event.target).is('img')) {
            this.updateDebounced();
        }
    }

    /**
     * Handle keydown event, prevent up/down arrows and home/end from scrolling content
     *
     * @param {object} event Event
     * @protected
     */
    handleKeyDownEvent(event) {
        if (!this.disabled && [KEY_END, KEY_HOME, KEY_ARROW_UP, KEY_ARROW_DOWN, KEY_TAB].includes(event.which)) {
            this.disabledByKeyboard = true;
            this.setDisabled(true);
        }
    }

    /**
     * Handle keyup event, enable scrolling
     *
     * @protected
     */
    handleKeyUpEvent() {
        if (this.disabled && this.disabledByKeyboard) {
            this.setDisabled(false);
        }
    }

    /*
     * Gravity wells
     * Regions where scroll becomes slower / smoother, used in places where elements
     * becomes / stops being sticky
     * ----------------------------------------------------------------------------------
     */

    /**
     * Update lerp speed of smooth scroller
     * Closed to the well means smaller lerp, which results in
     * appearance that scroll slows down
     *
     * @param {number} scroll Scroll position
     * @protected
     */
    updateGravityWellLerp(scroll) {
        if (!this.scroller) return;

        const wells = this.gravityWells;
        const viewportHeight = size.svh() * 100;
        let lerp = this.scroller.lerp;

        for (let i = 0; i < wells.length; i++) {
            const wellFrom = wells[i].offset - viewportHeight * GRAVITY_WELL_VH_DISTANCE;
            const wellTo = wells[i].offset + viewportHeight * GRAVITY_WELL_VH_DISTANCE;

            if (scroll > wellFrom && scroll < wellTo) {
                const diff = (wellTo - wellFrom) / 2;
                lerp *= Math.max(0, Math.min(1, (Math.abs(scroll - (wellFrom + diff)) / diff + GRAVITY_WELL_LERP_MIN) / (1 + GRAVITY_WELL_LERP_MIN)));
            }
        }

        this.scroller.scroll.lerp = lerp;
    }

    /**
     * Update delta of smooth scroller
     * We reduce delta when it goes through gravity well
     *
     * @param {Event} event Event
     * @param {object} event.detail Event details
     * @param {number} event.detail.current Current delta position
     * @param {number} event.detail.next Next delta position
     * @param {number} event.detail.delta Delta difference
     * @protcted
     */
    updateGravityWellDelta(event) {
        const detail = event.originalEvent.detail;
        const wells = this.gravityWells;
        const sign = Math.sign(detail.next - detail.current);
        const viewportHeight = size.svh() * 100;

        for (let i = 0; i < wells.length; i++) {
            const wellFrom = wells[i].offset - viewportHeight * GRAVITY_WELL_VH_DISTANCE;
            const wellTo = wells[i].offset + viewportHeight * GRAVITY_WELL_VH_DISTANCE;
            const scrollFrom = clamp(Math.min(detail.current, detail.next), wellFrom, wellTo);
            const scrollTo = clamp(Math.max(detail.current, detail.next), wellFrom, wellTo);
            const scrolledThroughWell = scrollTo - scrollFrom;

            if (scrolledThroughWell) {
                detail.next -= scrolledThroughWell * sign * (1 - GRAVITY_WELL_DELTA_MULTIPLIER);
            }
        }
    }

    /**
     * Update gravity well positions
     */
    updateGravityWells() {
        const viewportHeight = size.svh() * 100;

        this.gravityWells.forEach((well) => {
            const offset = well.$el.pageOffset();
            well.offset = offset.scrollTop + offset.height * well.element - viewportHeight * well.viewport;

            if (well.$debug) {
                well.$debug.css('top', `${well.offset}px`);
            }
        });
    }

    /**
     * Finds gravity well info
     *
     * @returns {array} Gravity well info
     * @protected
     */
    getGravityWells() {
        const wells = [];

        this.$content
            .find('[data-scroll-gravity-well]')
            .toArray()
            .forEach((el) => {
                const $el = $(el);
                let data = $el.data('scrollGravityWell');

                // Convert to array
                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    data = [data];
                }

                if (data && Array.isArray(data)) {
                    data.forEach((item) => {
                        if (typeof item.viewport === 'number' && typeof item.element === 'number') {
                            wells.push(this._createGravityWellObject($el, item.viewport / 100, item.element / 100, item.debug));
                        }
                    });
                }

                // Older version for compatibility:
                // data-scroll-gravity-well-viewport, data-scroll-gravity-well-element, data-scroll-gravity-well-debug
                const viewportAttr = $el.data('scrollGravityWellViewport');
                const elemnetAttr = $el.data('scrollGravityWellElement');
                const debugAttr = $el.data('scrollGravityWellDebug');

                if (typeof viewportAttr !== 'undefined' && typeof elemnetAttr !== 'undefined') {
                    const viewportPosition = (parseFloat(viewportAttr) || 0) / 100;
                    const elementPosition = (parseFloat(elemnetAttr) || 0) / 100;

                    wells.push(this._createGravityWellObject($el, viewportPosition, elementPosition, debugAttr));
                }
            });

        return wells;
    }

    /**
     * Create gravity well object
     *
     * @param {object} $el Element
     * @param {number} viewportPosition Viewport position, from 0 to 1
     * @param {number} elementPosition Element position, from 0 to 1
     * @returns {object}
     * @protected
     */
    _createGravityWellObject($el, viewportPosition, elementPosition, debugAttr) {
        const debug = debugAttr === true || false;
        const point = {
            $el: $el,
            viewport: viewportPosition,
            element: elementPosition,
            offset: 0,
            $debug: null,
        };

        if (process.env.NODE_ENV === 'development' && debug) {
            point.$debug = $('<div />')
                .css({
                    position: 'fixed',
                    left: '0px',
                    top: '0px',
                    width: '100%',
                    zIndex: 999,
                    'border-top': '5px solid rgba(255, 0, 0, 0.5)',
                    color: 'red',
                    padding: '10px',
                })
                .text(`Gravity well. Viewport: ${viewportPosition * 100}, Element: ${elementPosition * 100}`)
                .appendTo(this.$content);
        }

        return point;
    }

    /*
     * Scroll snapping
     * ----------------------------------------------------------------------------------
     */

    /**
     * Set snap points
     *
     * @param {array} [snapPoints=[]] Snap points
     */
    setScrollSnapPoints(snapPoints = []) {
        if (this.$content && this.$content.length) {
            // Save
            this.$content.data('snapPoints', snapPoints);

            this.snapPoints = snapPoints.map((point) => {
                // 'offset' exist for legacy purpose, not `viewport` and `element` should be used instead
                const $el = point.$el || $(point.reference);
                const offset = point.offset ? point.offset.match(/^(-?[\d.]+)vh$/) : null;
                const viewport = point.viewport || (offset ? parseFloat(offset[1]) / 100 || 0 : 0);
                const element = point.element || 0;
                const scrollable = point.scrollable || false;

                return {
                    $el,
                    viewport,
                    element,
                    scrollable,
                    direction: point.direction || 'both',
                    scroll: 0,
                    scrollEnd: 0,
                };
            });

            this.updateSnapPoints();
        } else {
            this.snapPoints = [];
        }
    }

    /**
     * Update
     */
    updateSnapPoints() {
        this.snapPoints.forEach((point, index) => {
            const boundingBox = point.$el.pageOffset();
            point.scroll = boundingBox.scrollTop + (boundingBox.scrollViewportSize * point.viewport) + (boundingBox.height * point.element);
            point.scrollEnd = point.scroll + boundingBox.scrollViewportSize;

            if (point.scrollable) {
                // Current item is scrollable
                point.scrollEnd = point.scroll + boundingBox.height - boundingBox.scrollViewportSize;
            } else if (index > 0 && this.snapPoints[index - 1].scrollable) {
                this.snapPoints[index - 1].scrollEnd = point.scroll - 1;
            }
        });

        if (process.env.NODE_ENV === 'development') {
            this.debugSnapPoints();
        }
    }

    /**
     * Find snap points info
     *
     * @returns {array} Snap point info
     * @protected
     */
    getSnapPoints() {
        const points = [];

        this.$content
            .find('[data-scroll-snap-point]')
            .toArray()
            .forEach((el) => {
                const $el = $(el);
                let data = $el.data('scrollSnapPoint');

                // Convert to array
                if (data && typeof data === 'object' && !Array.isArray(data)) {
                    data = [data];
                }

                if (data && Array.isArray(data)) {
                    data.forEach((item) => {
                        points.push({
                            reference: $el,
                            viewport: typeof item.viewport === 'number' ? item.viewport / 100 : 0,
                            element: typeof item.element === 'number' ? item.element / 100 : 0,
                            direction: item.direction || 'both',
                            scrollable: !!item.scrollable,
                        });
                    });
                }
            });

        return points;
    }

    /**
     * Snap to section after user has stopped scrolling
     *
     * @param {object} event Event
     * @protected
     */
    snapToSection(event) {
        const detail = event.originalEvent.detail;
        const scroll = detail.next;
        const points = this.snapPoints;
        const count = points.length;
        const viewportHeight = size.svh() * 100;
        const isScrollingDown = detail.delta < 0;

        // Scroll position of the closest scroll snap point and distance to it
        let closestScroll = -1;
        let closestDistance = Number.MAX_SAFE_INTEGER;
        let closestDirection = 'both';

        for (let i = 0; i < count; i++) {
            const point = points[i];
            const prevPoint = i > 0 ? points[i - 1] : null;
            const nextPoint = i < count - 1 ? points[i + 1] : null;
            let distance = Math.abs(point.scroll - scroll);
            let scrollTarget = point.scroll;

            // Ignore snapping to first point if we haven't scrolled to it yet
            // (current scroll position is before first snap point position)
            if (i === 0 && scroll < point.scroll) {
                break;
            }

            // Ignore snapping to last point if we already have scrolled past it
            if (i === count - 1 && scroll > point.scroll) {
                closestScroll = -1;
                break;
            }

            // Snap point with `scrollable: true` can be scrolled freely inside of it
            if (point.scrollable && scroll > point.scroll) {
                if (scroll < point.scrollEnd) {
                    // Inside scrollable area, don't snap to anything
                    closestScroll = -1;
                    closestDistance = Number.MAX_SAFE_INTEGER;
                    break;
                } else {
                    // Calculate distance from the end of the scrollable area
                    distance = Math.abs(point.scrollEnd - scroll);
                    scrollTarget = point.scrollEnd;
                }
            }

            // If there is space between this and previous item, and user has scrolled already half of the screen height
            // when scrolling up, then skip this item, which will cause previous item to be closer and will scroll to that
            // basically ignoring this one
            if (!point.scrollable && prevPoint && prevPoint.scrollEnd !== point.scroll && scroll > prevPoint.scrollEnd && scroll < point.scroll - viewportHeight / 2 && !isScrollingDown) {
                distance = Number.MAX_SAFE_INTEGER;
            }

            // If there is space between this and next item, and user has scrolled already half of the screen height
            // when scrolling down, then skip this item, which will cause next item to be closer and will scroll to that
            // basically ignoring this one
            if (!point.scrollable && nextPoint && nextPoint.scrollEnd !== point.scroll && scroll < nextPoint.scroll && scroll > point.scrollEnd - viewportHeight / 2 && isScrollingDown) {
                distance = closestDistance = Number.MAX_SAFE_INTEGER;
            }

            if (distance < closestDistance) {
                closestDistance = distance;
                closestScroll = scrollTarget;
                closestDirection = point.direction;
            }
        }

        if (closestScroll !== -1) {
            // Snap only if scroll direction matches, otherwise don't snap, basically making it free-scroll
            if (closestDirection === 'both' || (closestDirection === 'down' && isScrollingDown) || (closestDirection === 'up' && !isScrollingDown)) {
                this.scrollTo(closestScroll);
            }
        }
    }

    /**
     * Create snap point debug elements
     *
     * @protected
     */
    debugSnapPoints() {
        if (SCROLL_SNAP_DEBUG) {
            this.snapPoints.forEach((point) => {
                if (!point.$debug) {
                    const id = point.$el.attr('id');
                    const debugText = `
                        ${ id ? `#${ id }<br>` : '' }
                        { "viewport": ${ point.viewport * 100 }, "element": ${ point.element * 100 }${ point.scrollable ? ', "scrollable": true' : '' }${ point.direction !== 'both' ? `, "direction": "${ point.direction }"` : ''} }
                    `;

                    point.$debug = $('<div />')
                        .css({
                            position: 'fixed',
                            left: '0px',
                            top: point.scroll + 'px',
                            width: '100%',
                            zIndex: 999,
                            'border-top': '5px solid rgba(255, 0, 0, 0.5)',
                            color: 'red',
                            padding: '10px',
                        })
                        .html(debugText)
                        .appendTo(this.$content);
                } else {
                    point.$debug.css({
                        top: point.scroll + 'px',
                    });
                }
            });
        }
    }

    /**
     * Update snap point debug element positions
     *
     * @param {number} scroll Scroll position
     * @protected
     */
    updateDebug(scroll) {
        if (SCROLL_SNAP_DEBUG) {
            this.snapPoints.forEach((point) => {
                if (point.$debug) {
                    point.$debug.css('transform', `translateY(${-scroll}px)`);
                }
            });
        }

        this.gravityWells.forEach((point) => {
            if (point.$debug) {
                point.$debug.css('transform', `translateY(${-scroll}px)`);
            }
        });
    }
}

$.smoothScrollCall = {};

$.fn.scroller = createPlugin(SmoothScroller, {
    namespace: 'smooth-scroll',
});
