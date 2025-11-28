import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import 'util/animation/jquery.transition';
import 'components/jquery.transition-sequences';

import ResponsiveComponent from 'components/responsive-component';
import PromiseWithResolvers from 'util/promise-with-resolvers';

const EVENT_CHANGE = 'change.tabs';
const EVENT_CHANGED = 'changed.tabs';

const EVENT_OPEN = 'open.tabs';
const EVENT_OPENED = 'opened.tabs';
const EVENT_CLOSE = 'close.tabs';
const EVENT_CLOSED = 'closed.tabs';

/**
 * Tabs component
 */
export default class Tabs extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // CSS selector to find an tabs headings
            // Complex selector to prevent matching accordion heading
            headingSelector: '[aria-controls]:not([data-accordion-heading-id]), [data-tabs-heading-id]',

            // CSS selector to find an tabs contents
            contentSelector: '[role="tabpanel"], [data-tabs-content-id]',

            // CSS selector to find "Next" and "Previous" arrows, allows switching between tabs
            // using arrows
            arrowNextSelector: '.js-tabs-next',
            arrowPrevSelector: '.js-tabs-prev',

            // CSS selector to find element for counter text showing currently selected tab index
            // and tab count "1 / 10"
            counterSelector: '.js-tabs-counter',

            // CSS input selector, input value is updated with tab id when tabs change and
            // tabs are changed when input value changes
            inputSelector: null,

            // Enable / disable inputs inside tab contents for contents which are shown / hidden
            toggleInputs: false,
            toggleInputsSelector: 'input:not([type="hidden"]), select, textarea',

            // CSS classname which is added to the active tab heading
            activeHeadingClassName: 'is-active',

            // Attribute which is set on active tab heading
            selectedAttribute: 'aria-selected',

            // Attribute which is set on inactive tab content
            hiddenAttribute: 'aria-hidden',

            // Use animation to change tab container height for smoother transition between tabs
            animateHeight: true,

            // Animation to show tab content if it's after currently selected tab content
            animationInRight: 'tabs-in',

            // Animation to show tab content if it's before currently selected tab content
            animationInLeft: 'tabs-in',

            // Animation to hide tab content if it's before newly selected tab content
            animationOutRight: 'tabs-out',

            // Animation to hide tab content if it's after newly selected tab content
            animationOutLeft: 'tabs-out',

            // Element animation attribute names
            // Not only is used `ATTRIBUTE="..."`, but also `ATTRIBUTE-left="..."` and `ATTRIBUTE-right="..."`
            attrAnimationIn: 'data-tabs-element-animation-in',
            attrAnimationOut: 'data-tabs-element-animation-out',

            // Classname which is added to the element which is animating in
            animatingInClassName: 'tabs-contents__content--animating-in',

            // Classname which is added to the last element which is animating in
            // Useful is stopPreviousAnimation is false
            animatingTopClassName: 'tabs-contents__content--animating-top',

            // Allow to change tabs before previous tab change animation has been completed
            quickNav: true,

            // Reset content "reveal" effects when changing tabs
            revealReset: true,

            // Update page hash when tabs change, when page is reloaded tab is opened based on hash value
            updateHash: false,
        });
    }

    init() {
        const options = this.options;
        const $container = this.$container;

        this.$input = options.inputSelector ? $(options.inputSelector) : $();
        this.$contents = this.getContents();
        this.activeId = this.getId();
        this.hashReady = false;
        this.animating = {};
        this.isAnimating = false;
        this.triggeredBy = null;

        this.finalizePromise = null;

        this.$next = options.arrowNextSelector ? $container.find(options.arrowNextSelector) : $();
        this.$prev = options.arrowPrevSelector ? $container.find(options.arrowPrevSelector) : $();
        this.$counter = options.counterSelector ? $container.find(options.counterSelector) : $();
    }

    enable() {
        if (super.enable()) {
            this.activeId = this.getId();

            const ns = this.ns;

            if (this.$input.length) {
                // Input can control tabs, there could be no headings, eg. checkout page
                this.$input.on(`change.${ns}`, this.handleInputChange.bind(this));

                // Make sure UI state matches value
                const id = this.getIdFromInput(this.$input);

                if ((id || id === '') && this.activeId != id) {
                    this.open(id);
                }
            }

            this.$container.on(`click.${ns} returnkey.${ns}`, this.options.headingSelector, this.handleHeadingClick.bind(this));

            // Arrow navigation
            this.$next.on(`click.${ns} returnkey.${ns}`, this.next.bind(this));
            this.$prev.on(`click.${ns} returnkey.${ns}`, this.prev.bind(this));

            // Open item based on hash value
            this.handleHashChange();
        }
    }

    disable() {
        if (super.disable()) {
            // Swap back to first tab
            this.swap(this.getId(0));

            // Page loaded with accordion disabled, prevent accordion toggle when it becomes
            // enabled
            this.hashReady = true;

            // Detach listeners
            const ns = this.ns;
            this.$container.add(this.$input).add(this.$next).add(this.$prev).off(`.${ns}`);
        }
    }

    /*
     * API methods
     * ----------------------------------------------------
     */

    /**
     * Returns tab count
     */
    getCount() {
        const ids = {};

        // Filter only unique contents by ids
        return this.getContents().filter((_index, content) => {
            const id = this.getId($(content));

            if (id in ids) {
                return false;
            } else {
                ids[id] = true;
                return true;
            }
        }).length;
    }

    /**
     * Open next tab based on DOM order
     */
    next(event) {
        if (event && event.isDefaultPrevented()) return;

        const $contents = this.getContents();
        const index = (this.getIndex(this.activeId) + 1) % $contents.length;
        const $content = $contents.eq(index);
        const nextId = this.getId($content);

        // We will use forward animation if we change from last to first item
        this.triggeredBy = 'next';
        this.open(nextId);
    }

    /**
     * Open previous tab based on DOM order
     */
    prev(event) {
        if (event && event.isDefaultPrevented()) return;

        const $contents = this.getContents();
        const index = (this.getIndex(this.activeId) - 1 + $contents.length) % $contents.length;
        const $content = $contents.eq(index);
        const prevId = this.getId($content);

        // We will use backward animation if we change from first to last item
        this.triggeredBy = 'prev';
        this.open(prevId);
    }

    /**
     * Open tab by id
     *
     * @param {string} active Tab id
     */
    open(active) {
        const prevActive = this.activeId;
        if (prevActive !== active && (!this.isAnimating || this.options.quickNav)) {
            this.activeId = active;
            this.isAnimating = true;
            this.updateCounter();

            // Update page hash
            if (this.options.updateHash) {
                document.location.replace(`${document.location.pathname}#${active}`);
            }

            // Trigger event on content
            this.animate(active, prevActive).then(() => {
                this.triggerEvents(true, active, prevActive);
            });
        }
    }

    /**
     * Open tab by index
     *
     * @param {number} index Tab index
     */
    openByIndex(index) {
        const $contents = this.getContents();
        const $content = $contents.eq(index);
        const id = this.getId($content);

        this.open(id);
    }

    /**
     * Instantly open tab without animation
     *
     * @param {string} active Tab id
     */
    swap(active) {
        const prevActive = this.activeId;

        if (prevActive !== active && (!this.isAnimating || this.options.quickNav)) {
            this.activeId = active;

            const $content = this.getContent(active);
            const $prevContent = this.getContent(prevActive);

            if ($content.length) {
                $content.attr(this.options.hiddenAttribute, false);
                $prevContent.attr(this.options.hiddenAttribute, true);
            }

            // Animate headings
            this.animateHeading(active, 'in');
            this.animateHeading(prevActive, 'out');

            // Animate elements
            this.animateElements($content, 'in', 'right', Promise.resolve());
            this.animateElements($prevContent, 'out', 'left', Promise.resolve());

            // Value
            this.updateInput(active);
            this.updateInputs(active, prevActive);

            // Trigger event on content
            this.triggerEvents(false, active, prevActive);
            this.triggerEvents(true, active, prevActive);

            this.updateComponents($content);
        }
    }

    /*
     * Events
     * ----------------------------------------------------
     */

    /**
     * On hash change open corresponding tab
     *
     * @protected
     */
    handleHashChange() {
        if (!this.hashReady) {
            this.hashReady = true;

            if (document.location.hash) {
                const id = document.location.hash.replace('#', '');

                if (id && this.hasContent(id)) {
                    this.open(id);
                }
            }
        }
    }

    /**
     * Open tab on heading click
     *
     * @param {object} event Event
     * @protected
     */
    handleHeadingClick(event) {
        if (event.isDefaultPrevented()) return;

        // Ignore clicks on arrows, arrows may have aria-controls attributes for ARIA purposes
        const $arrow = $(event.target).closest(`${this.options.arrowNextSelector}, ${this.options.arrowPrevSelector}`);

        if (!$arrow.length) {
            const $heading = $(event.currentTarget).not(this.options.contentSelector);
            const activeId = this.getId($heading);
            const mode = $heading.is('[data-tabs-animate="false"]') ? 'swap' : 'open';

            // Link inside the heading, ignore click on link which is not a hash link
            const $link = $(event.target).closest('a[href]:not([href^="#"])');
            if ($link && !$link.is($heading) && $link.closest($heading).length) {
                return;
            }

            if (typeof activeId !== 'undefined') {
                if (this.$contents.length) {
                    if (!this.hasContent(activeId)) {
                        return;
                    }
                } else if (!this.$input.length) {
                    // There are no contents and no input, invalid heading
                    return;
                }

                if (this.activeId !== activeId) {
                    if (this.$contents.length) {
                        if (this.hasContent(activeId)) {
                            this[mode](activeId);
                        }
                    } else if (this.$input.length) {
                        this[mode](activeId);
                    }
                }

                event.preventDefault();
            }
        }
    }

    /**
     * Open tab on input change
     *
     * @param {object} event Event
     * @protected
     */
    handleInputChange(event, data) {
        // eslint-disable-line
        const activeId = this.getIdFromInput(this.$input);

        if (this.activeId !== activeId) {
            this.triggeredBy = (data || {}).triggeredBy || '';
            this.open(activeId);
        }
    }

    /*
     * Internal methods
     * ----------------------------------------------------
     */

    /**
     * Returns current active tab id
     *
     * @returns {string} Active tab id
     * @protected
     */
    getActiveItemId() {
        const options = this.options;
        const headingId = this.getId(this.getHeadingByClassName(options.activeHeadingClassName));

        if (typeof headingId === 'undefined') {
            // There is no active heading, try locating content
            const $active = this.$contents.filter(function () {
                const hidden = $(this).attr(options.hiddenAttribute);
                return !hidden || hidden === 'false';
            });

            return this.getId($active);
        } else {
            return headingId;
        }
    }

    /**
     * Returns heading matching space separated classname, eg. from options
     *
     * @param {string} className Space separated classname
     * @returns {object} Heading element
     */
    getHeadingByClassName(className) {
        if (className) {
            const selector = '.' + className.split(' ').join('.');
            return this.$container.find(this.options.headingSelector).not(this.options.contentSelector).filter(selector);
        } else {
            return $();
        }
    }

    /**
     * Returns tab id from an element
     *
     * @param {object} $element Element
     * @returns {string} Tab id
     */
    getId($element) {
        let id;

        if (typeof $element === 'undefined') {
            return this.getActiveItemId();
        } else if (typeof $element === 'number') {
            const index = $element;
            return this.getId(this.$contents.eq(index));
        } else if (typeof $element === 'string') {
            // ID
            if (this.getContent($element).length) {
                return $element;
            }
        } else if ($element && typeof $element === 'object' && $element.attr) {
            id = $element.attr('aria-controls');

            if (typeof id === 'undefined') {
                id = $element.attr('data-tabs-heading-id');
            }
            if (typeof id === 'undefined') {
                id = $element.attr('data-tabs-content-id');
            }

            if (typeof id === 'undefined') {
                id = $element.attr('id');
            }
        }

        return id;
    }

    /**
     * Returns tab id from input value
     *
     * @param {JQuery} $input Input
     * @returns {string} Tab id
     */
    getIdFromInput($input) {
        let value = $input.val();

        if ($input.is(':radio')) {
            value = $input.filter(':checked').val();
        } else if ($input.is(':checkbox')) {
            value = $input.is(':checked') ? 'checked' : 'unchecked';
        }

        return this.getId(this.getHeading(value)) || this.getId(this.getContent(value));
    }

    /**
     * Returns input value from tab id
     *
     * @param {string} id Tab id
     * @returns {string|null} Input value
     */
    getInputValueFromId(id) {
        const $heading = this.getHeading(id);
        return $heading.attr('data-input-value') || this.getId($heading) || this.getId(this.getContent(id));
    }

    /**
     * Returns element index by id or active index
     *
     * @param {string} [id] Tab id
     * @returns {number} Tab index
     */
    getIndex(id) {
        if (typeof id === 'undefined' && id !== this.activeId) {
            return this.getIndex(this.activeId);
        } else {
            return this.$contents.index(this.getContent(id));
        }
    }

    /**
     * Returns true if there is a content with given id
     *
     * @param {string} id Tab id
     * @returns {boolean} True if content exists, otherwise false
     */
    hasContent(id) {
        return !!this.getContent(id).length;
    }

    /**
     * Return all content elements, but filters out all contents beloging to
     * tabs nested deeper inside
     *
     * @returns {object} Contents tabs
     * @protected
     */
    getContents() {
        const $contents = this.$container.find(this.options.contentSelector);

        return $contents.filter(function () {
            return $(this).parent().closest($contents).length === 0;
        });
    }

    /**
     * Returns content by id
     * Content element must have id or data-tabs-content-id attribute with given value
     *
     * @param {string} id Tab id
     * @returns {object} Content element
     */
    getContent(id) {
        return id || id === '' ? (String(id).match(/^[a-z0-9-_]+$/i) ? this.$contents.filter(`#${id}, [data-tabs-content-id="${id}"]`) : this.$contents.filter(`[data-tabs-content-id="${id}"]`)) : $();
    }

    getHeading(id) {
        return id || id === '' ? this.$container.find('[aria-controls="' + id + '"], [data-tabs-heading-id="' + id + '"], [data-input-value="' + id + '"]').not(this.options.contentSelector) : $();
    }

    /**
     * Update input value
     *
     * @param {string} active Tab id
     * @param {string} [triggeredBy=''] Trigger
     * @protected
     */
    updateInput(active, triggeredBy = '') {
        // Change input value
        const $input = this.$input;

        if ($input.length) {
            const id = this.getInputValueFromId(active) || active;

            if ($input.is(':radio')) {
                $input.filter((_, input) => $(input).val() === active).prop('checked', true);
                $input.filter((_, input) => $(input).val() !== active).prop('checked', false);
                $input.trigger('change', { triggeredBy: triggeredBy });
            } else if ($input.is(':checkbox')) {
                $input.prop('checked', active === 'checked').trigger('change', { triggeredBy: triggeredBy });
            } else {
                $input.val(id).trigger('change', { triggeredBy: triggeredBy });
            }
        }
    }

    /**
     * Enable / disable inputs for tabs which are shown / hidden
     *
     * @param {string} active Tab id
     * @param {string} prevActive Previous tab id
     * @protected
     */
    updateInputs(active, prevActive) {
        if (this.options.toggleInputs) {
            const $content = this.getContent(active);

            if ($content.length) {
                const $inputs = $content.find(this.options.toggleInputsSelector);
                $inputs.prop('disabled', false);
            }

            const $prevContent = this.getContent(prevActive);

            if ($prevContent.length) {
                const $inputs = $prevContent.find(this.options.toggleInputsSelector);
                $inputs.prop('disabled', true);
            }
        }
    }

    /**
     * Update counter text
     */
    updateCounter() {
        const index = this.getIndex(this.activeId);
        this.$counter.text(`${index + 1}`);
    }

    /*
     * Internal animation methods
     * ----------------------------------------------------
     */

    /**
     * Animate from one tab to another
     */
    animate(active, prevActive) {
        const prevIndex = this.getIndex(prevActive);
        const index = this.getIndex(active);
        const count = this.getCount();
        const triggeredBy = this.triggeredBy;
        let animationDirectionIn = index > prevIndex ? 'right' : 'left';
        let animationDirectionOut = index > prevIndex ? 'left' : 'right';

        // Next / prev buttons should keep animation in same direction
        if (index === count - 1 && prevIndex === 0 && triggeredBy === 'prev') {
            animationDirectionIn = 'left';
            animationDirectionOut = 'right';
        } else if (prevIndex === count - 1 && index === 0 && triggeredBy === 'next') {
            animationDirectionIn = 'right';
            animationDirectionOut = 'left';
        }

        if (this.finalizePromise) {
            // Trigger previous finalize immediatelly
            this.finalizePromise.resolve();
        }

        this.triggeredBy = '';
        this.finalizePromise = new PromiseWithResolvers();

        const animationNameIn = this.getAnimationName('in', animationDirectionIn);
        const animationNameOut = this.getAnimationName('out', animationDirectionOut);
        const $nextContent = animationNameIn ? this.getContent(active) : $();
        const $prevContent = animationNameOut ? this.getContent(prevActive) : $();
        let $stop = $().add($nextContent).add($prevContent);

        if (this.options.animateHeight) {
            $stop = $stop.add(this.$container);
        }

        if (this.animating[active] === 'out') {
            // Animations were changed so quickly active is still animating out
            $stop = $stop.add(this.getContent(active));
        }

        // Animated elements
        $stop = $stop.add(this.getAnimatedElements($nextContent, 'in', animationDirectionIn));
        $stop = $stop.add(this.getAnimatedElements($nextContent, 'out', animationDirectionIn));
        $stop = $stop.add(this.getAnimatedElements($nextContent, 'in', animationDirectionOut));
        $stop = $stop.add(this.getAnimatedElements($nextContent, 'out', animationDirectionOut));
        $stop = $stop.add(this.getAnimatedElements($prevContent, 'in', animationDirectionIn));
        $stop = $stop.add(this.getAnimatedElements($prevContent, 'out', animationDirectionIn));
        $stop = $stop.add(this.getAnimatedElements($prevContent, 'in', animationDirectionOut));
        $stop = $stop.add(this.getAnimatedElements($prevContent, 'out', animationDirectionOut));

        // Stop previous animations
        return new Promise((resolve) => {
            $stop.transitionstop(() => {
                this.animating[active] = 'in';
                this.animating[prevActive] = 'out';

                // Animate headings
                this.animateHeading(active, 'in', animationDirectionIn);
                this.animateHeading(prevActive, 'out', animationDirectionOut);

                // Animate contents, synchronized animation and setting animation complete state
                Promise.all([this.animateContent(active, 'in', animationDirectionIn), this.animateContent(prevActive, 'out', animationDirectionOut), this.animateHeight(active, prevActive, animationDirectionIn)]).then(() => {
                    this.finalizePromise.resolve();
                    this.finalizeContent(active, 'in', animationDirectionIn);
                    this.finalizeContent(prevActive, 'out', animationDirectionOut);

                    this.finalizeHeight(active, prevActive);

                    this.isAnimating = false;

                    // Animation completed, resolve promise
                    resolve();
                });

                this.updateInput(active, triggeredBy);
                this.updateInputs(active, prevActive);
            });
        });
    }

    // eslint-disable-next-line no-unused-vars
    animateHeading(id, animationState, animationDirection) {
        const $heading = id || id === '' ? this.getHeading(id) : $();

        if ($heading.length) {
            if (this.options.activeHeadingClassName) {
                $heading.toggleClass(this.options.activeHeadingClassName, animationState === 'in');
            }

            if (animationState === 'in') {
                $heading.attr(this.options.selectedAttribute, 'true');
            } else {
                $heading.attr(this.options.selectedAttribute, 'false');
            }
        }
    }

    animateContent(id, animationState, animationDirection) {
        const $content = id || id === '' ? this.getContent(id) : $();

        if ($content.length) {
            const animatingClassNameIn = this.options.animatingInClassName;

            const promises = $content.toArray().map((content) => {
                const $content = $(content);
                const animationName = this.getAnimationName(animationState, animationDirection, $content);
                const animationNameActive = animationName.split(' ').join('--active ') + '--active';
                const animationNameInactive = animationName.split(' ').join('--inactive ') + '--inactive';
                const animatingTopClassName = this.options.animatingTopClassName;

                if (animationName) {
                    const promise = new PromiseWithResolvers();
                    const promiseElements = new PromiseWithResolvers();

                    if (animationState === 'in') {
                        // Reset item animations
                        if ($.fn.revealReset && this.options.revealReset) {
                            $content.revealReset();
                        }

                        $content.transition(
                            {
                                before: ($content) => $content.addClass(`animation ${animationName} ${animationNameInactive} ${animatingClassNameIn} ${animatingTopClassName} disable-transitions`).attr(this.options.hiddenAttribute, false),
                                transition: ($content) => $content.removeClass(`${animationNameInactive} disable-transitions`).addClass(`${animationNameActive}`).attr(this.options.hiddenAttribute, false),
                                after: () => {
                                    return promise.resolve();
                                },
                            },
                            {
                                before: ($content) => {
                                    this.getAnimatedElements($content, animationState, animationDirection).addClass('is-invisible');
                                    this.updateComponents($content);
                                },
                                transition: ($content) => {
                                    // Animate individual elements with data-tabs-element-in, data-tabs-element-out attributes
                                    this.animateElements($content, animationState, animationDirection, this.finalizePromise).then(() => {
                                        promiseElements.resolve();
                                    });
                                },
                            },
                        );
                    } else {
                        $content.transition(
                            {
                                before: ($content) => $content.addClass(`animation ${animationName} ${animationNameInactive} disable-transitions`).removeClass(`${animatingTopClassName}`),
                                transition: ($content) => $content.removeClass(`${animationNameInactive} disable-transitions`).addClass(`${animationNameActive}`),
                                after: () => promise.resolve(),
                            },
                            {
                                transition: ($content) => {
                                    // Animate individual elements with data-tabs-element-in, data-tabs-element-out attributes
                                    this.animateElements($content, animationState, animationDirection, this.finalizePromise).then(() => {
                                        promiseElements.resolve();
                                    });
                                },
                            },
                        );
                    }

                    return Promise.all([promise, promiseElements]);
                } else {
                    // Animate individual elements with data-tabs-element-in, data-tabs-element-out attributes
                    this.animateElements($content, animationState, animationDirection, Promise.resolve());

                    if (animationState === 'in' && $.fn.revealReset && this.options.revealReset) {
                        $content.revealReset();
                    }

                    $content.removeClass(animatingTopClassName);
                    return Promise.resolve();
                }
            });

            return Promise.all(promises);
        } else {
            return Promise.resolve();
        }
    }

    finalizeContent(id, animationState, animationDirection) {
        const $content = id ? this.getContent(id) : $();

        if ($content.length) {
            const animatingInClassName = this.options.animatingInClassName;
            const animatingTopClassName = this.options.animatingTopClassName;

            $content.each((_, content) => {
                const $content = $(content);
                const animationName = this.getAnimationName(animationState, animationDirection, $content);
                const animationNameActive = animationName.split(' ').join('--active ') + '--active';
                const animationNameInactive = animationName.split(' ').join('--inactive ') + '--inactive';

                if (animationState === 'in') {
                    $content.removeClass(`${animationName} ${animationNameInactive} ${animationNameActive} ${animatingInClassName} ${animatingTopClassName}`);
                } else {
                    $content.removeClass(`${animationName} ${animationNameInactive} ${animationNameActive}`);
                }
            });

            // Update animation state
            if (animationState === 'in') {
                if (this.animating[id] === 'in') {
                    this.animating[id] = false;
                }
            } else {
                if (id !== this.activeId) {
                    $content.attr(this.options.hiddenAttribute, true);
                    this.animating[id] = false;

                    if (this.animating[id] === 'out') {
                        this.animating[id] = false;
                    }
                }
            }
        }
    }

    animateHeight(active, prevActive, animationDirection) {
        const $activeContent = active ? this.getContent(active) : $();
        const $prevContent = prevActive ? this.getContent(prevActive) : $();
        const $container = ($activeContent.length ? $activeContent : $prevContent).parent();

        if (this.options.animateHeight) {
            const $activeElements = this.getAnimatedElements($activeContent, 'in', animationDirection).not('.is-hidden');
            const $activeHiddenElements = this.getAnimatedElements($activeContent, 'in', animationDirection).filter('.is-hidden');

            // Get sizes
            $container.css('overflow', 'hidden').addClass('tabs-height-test');

            const heightFrom = $container.toArray().map((container) => $(container).height() || 0);
            let heightTo = 0;

            if (active) {
                $activeContent.css('overflow', 'hidden');
                $activeContent.css('display', 'block');
                $activeElements.css('display', 'block');
                $activeHiddenElements.removeClass('is-hidden');
            }

            // Events, trigger while element is visible, but before animation to make sure
            // element is in the DOM and all plugins attached to these events have elements visible
            this.triggerEvents(false, active, prevActive);

            if (active) {
                heightTo = $container.toArray().map((container) => $(container).find($activeContent).height() || 0);

                $activeContent.css('overflow', '').css('display', '');
                $activeElements.css('display', '');
                $activeHiddenElements.addClass('is-hidden');
            }

            // Hide
            $container.css('overflow', '').removeClass('tabs-height-test');

            // Animate, supports multiple containers
            return new Promise((resolve) => {
                $container.each((index, container) => {
                    if (heightFrom[index] !== heightTo[index]) {
                        const $container = $(container);

                        $container.transition({
                            before: ($container) => $container.css('height', heightFrom[index]).addClass('animation--height'),
                            transition: ($container) => $container.css('height', heightTo[index]),
                            after: () => resolve(),
                        });
                    } else {
                        resolve();
                    }
                });
            });
        } else {
            this.triggerEvents(false, active, prevActive);
            return Promise.resolve();
        }
    }

    finalizeHeight(active, prevActive) {
        if (this.options.animateHeight) {
            const $activeContent = active ? this.getContent(active) : $();
            const $prevContent = prevActive ? this.getContent(prevActive) : $();
            const $container = ($activeContent.length ? $activeContent : $prevContent).parent();

            if ($container.length) {
                $container.css('height', '').css('overflow', '').removeClass('animation--height');
            }
        }
    }

    /**
     * Returns animation classname
     *
     * @param {string} animationState State, either 'in' or 'out'
     * @param {string} animationDirection Direction, either 'left' or 'right'
     * @param {JQuery} [$content] Optional content element
     * @returns {string} Animation classname
     * @protected
     */
    getAnimationName(animationState, animationDirection, $content = null) {
        const options = this.options;
        let animationName;

        // Read animation name from the content
        if ($content && $content.length) {
            let attributeName = '';
            let attributeValue = null;

            if (animationState === 'in') {
                attributeName = animationDirection === 'right' ? 'data-tabs-animation-in-right' : 'data-tabs-animation-in-left';
            } else {
                attributeName = animationDirection === 'right' ? 'data-tabs-animation-out-right' : 'data-tabs-animation-out-left';
            }

            attributeValue = $content.attr(attributeName);

            if (typeof attributeValue !== 'undefined') {
                animationName = attributeValue;
            }
        }

        if (typeof animationName === 'undefined') {
            if (animationState === 'in') {
                animationName = animationDirection === 'right' ? options.animationInRight : options.animationInLeft;
            } else {
                animationName = animationDirection === 'right' ? options.animationOutRight : options.animationOutLeft;
            }
        }

        return 'animation--' + animationName.split(' ').join(' animation--');
    }

    /**
     * Update components which depend on element size
     *
     * @param {JQuery} $content Content
     * @protected
     */
    updateComponents($content) {
        // Title animation
        // $content.find('.js-tabs-text').transition('title');

        // Components
        if ($.fn.parallax) {
            $content.find('[data-plugin~="parallax"]').app().parallax('refresh');
        }
    }

    /*
     * Element animations
     * -----------------------------------------------------------------
     */

    /**
     * Returns elements which have data-tabs-element-in or data-tabs-element-out attribute
     *
     * @param {object} $content
     * @param {string} animationState
     * @returns {object} Elements
     */
    getAnimatedElements($content, animationState, animationDirection) {
        const options = this.options;
        const attr = animationState == 'in' ? options.attrAnimationIn : options.attrAnimationOut;

        return $content.find(`[${attr}], [${attr}-${animationDirection}]`);
    }

    animateElements($content, animationState, animationDirection, mainAnimationCompletePromise) {
        const options = this.options;
        const $elements = this.getAnimatedElements($content, animationState, animationDirection);
        const attr = animationState == 'in' ? options.attrAnimationIn : options.attrAnimationOut;

        const promises = $elements.toArray().map((element) => {
            const $element = $(element);
            const animation = $element.attr(`${attr}-${animationDirection}`) || $element.attr(attr);
            const delay = parseFloat($element.attr(`${attr}-${animationDirection}-delay`) || $element.attr(`${attr}-delay`)) || 0;

            // Promise which is resolved when this animation completes
            return new Promise((resolve) => {
                // Delay hiding element until promise is resolved
                $element.transition(
                    {
                        delay: delay,
                        before: () => {
                            if (animationState == 'in') {
                                this.updateComponents($element);
                            }
                        },
                        after: function () {
                            resolve();

                            // Delay completing animation until main animation promise is resolved
                            // this is to make sure elements are not hidden until all animations are complete
                            return mainAnimationCompletePromise;
                        },
                    },
                    animation,
                );
            });
        });

        return Promise.all(promises);
    }

    /**
     * Trigger events
     *
     * @param {boolean} completed Change has completed
     * @param {string|number} active Active item id
     * @param {string|number} prevActive Previous active item id
     * @protected
     */
    triggerEvents(completed, active, prevActive) {
        const $event = active ? this.getContent(active) : this.getContent(prevActive);

        if (completed) {
            $event.trigger(EVENT_CHANGED, { id: active, previous: prevActive });
            $event.trigger(EVENT_OPENED, { id: active, previous: prevActive });
            $event.trigger(EVENT_CLOSED, { id: active, previous: prevActive });
            $event.trigger('appear');
        } else {
            $event.trigger(EVENT_CHANGE, { id: active, previous: prevActive });
            $event.trigger(EVENT_OPEN, { id: active, previous: prevActive });
            $event.trigger(EVENT_CLOSE, { id: active, previous: prevActive });
            $event.trigger('appear');
        }
    }
}

$.fn.tabs = createPlugin(Tabs, {
    api: ['open', 'openByIndex', 'swap', 'getContent', 'hasContent', 'getHeading', 'getActiveItemId', 'getCount', 'getId', 'getIndex', 'next', 'prev', 'instance'],
});
