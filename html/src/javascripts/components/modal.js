import $ from 'common/jquery';
import barba from '@barba/core';
import createPlugin from 'jquery-plugin-generator';
import debounce from 'lodash/debounce';
import responsive from 'util/responsive';
import detect from 'util/detect';
import namespace from 'util/namespace';
import isValidSelector from 'util/jquery/is-valid-selector';
import 'util/jquery/destroyed';
import 'util/jquery/is-valid-selector';
import 'util/animation/jquery.transition';
import focusLock from 'lib/dom-focus-lock';
import preload from 'util/preload/preload';

let activeModal = null;
let openModalCount = 0;

// jQuery event name which is triggered when modal is about to be shown
const EVENT_OPEN = 'open.modal';
// jQuery event name which is triggered after modal is shown
const EVENT_OPENED = 'opened.modal';
// jQuery event name which is triggered when modal is about to be hidden
const EVENT_CLOSE = 'close.modal';
// jQuery event name which is triggered after modal is hidden
const EVENT_CLOSED = 'closed.modal';

// Full screen modal classname, used to detect if we need to use hash link
// transition or not
const MODAL_FULL_SCREEN_CLASSNAME = 'modal--full';

// Modals are fullscreen on mobile
const MODAL_FULL_SCREEN_MOBILE = true;

/**
 * Modal
 */
export default class Modal {
    static get Defaults() {
        return {
            // Automatically close modal when clicking outside of it
            autoClose: true,

            // CSS selector clicking on which won't automatically close modal
            autoCloseIgnoreSelector: '.js-modal-ignore-auto-close',

            // Close modal when clicking escape key
            keyboardClose: true,

            // Close button selector
            closeSelector: '.js-modal-close',

            // Classname added to the modal
            className: 'modal',

            // Classname which is used when modal is hidden
            classNameHidden: 'is-hidden',

            // Classname added to modal when content is using custom scroll
            classNameCustomScroll: 'modal--with-scrollable-content',

            // Element to which to apply smooth scrolling, optional
            selectorCustomScroll: '.js-modal-scrollable-content',

            // CSS animations used to show / hide modal
            animationNameIn: 'modal-in',
            animationNameOut: 'modal-out',

            // CSS animations to show / hide background when clicking on a hash link
            animationLinkTransitionIn: 'modal-link-transition-in',

            // Classname added to the <html> elemenet when modal is open
            htmlScrollClassName: 'with-modal',

            // Prevent page behind the modal scrolling on iOS
            preventIOSScroll: true,

            // Reset scroll to top when modal is closed
            resetScrollOnClose: true,

            // Prevent multiple modals from being open at the same time
            // If one modal will open another one will close
            onePerPage: true,

            // If in modal content is a form, then reset form values after modal
            // has been hidden
            resetFormOnClose: true,

            // If modal element has 'reveal' plugin attached then reset reveal animations
            // which will start them again when modal is shown
            resetRevealOnClose: true,

            // Automatically attach modalTrigger to elements with href="#ID_OF_MODAL"
            attachTriggers: true,

            // Classname added to the trigger element when modal is open
            triggerActiveClassName: null,

            // Restore focus after modal closing modal
            restoreFocus: true,
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$ignoreClick = $container.find(this.options.autoCloseIgnoreSelector);

        if (!this.$ignoreClick.length) {
            this.$ignoreClick = this.$container;
        }

        this.namespace = namespace();
        this.triggerNamespace = namespace();
        this.visible = !$container.hasClass(this.options.classNameHidden);
        this.$trigger = $();
        this.$focused = $();

        $container.addClass(this.options.className);
        $container
            .attr('tabindex', 0)
            .attr('role', 'dialog')
            .attr('aria-hidden', this.visible ? 'false' : 'true');

        // Handle hash link click
        this.$container.on('click', 'a[href*="#"]', this.handleHashLinkClick.bind(this));

        // Custom scroll element cache saved when modal is opened and restored when modal is closed
        this.$prevScrollableContent = null;
        this.$prevScrollableParent = null;

        // Move modal into .js-modal if it's not already there
        const $parent = $container.closest('.js-page-content').siblings('.js-modal');

        if ($parent.length) {
            $parent.append($container);
        }

        // // Clean up global events to prevent memory leaks and errors, if pages are dynamically loaded using JS
        // // Requires util/jquery/destroyed.js */
        $container.on('destroyed', this.destroy.bind(this));

        if (this.visible) {
            openModalCount++;

            this.beforeModalShow();
            this.setupFocus();
            this.afterModalShow();
        }

        // Attach click listeners to the trigger elements
        if (this.options.attachTriggers) {
            const id = $container.attr('id');

            if (id) {
                $(document).on(`click.${this.triggerNamespace} returnkey.${this.triggerNamespace}`, `a[href="#${id}"]`, this.handleDocumentLinkClick.bind(this));
                $(document).on(`mouseover.${this.triggerNamespace} touchstart.${this.triggerNamespace}`, `a[href="#${id}"]`, this.loadImages.bind(this));
            }
        }
    }

    /**
     * Change modal options
     *
     * @param {object} options Options
     */
    setOptions(options) {
        $.extend(this.options, options || {});
    }

    /**
     * Destructor
     */
    destroy() {
        if (this.visible) {
            openModalCount = Math.max(openModalCount - 1, 0);
        }

        // Remove reference to this modal
        if (this === activeModal) {
            activeModal = null;
        }

        $(document).off(`.${this.namespace}`).off(`.${this.triggerNamespace}`);

        if (this.visible) {
            this.beforeModalHide();
            $('html').removeClass(this.options.htmlScrollClassName);
        }

        this.$trigger = $();
    }

    /**
     * Returns scrollable content
     *
     * @returns {object} Scrollable content
     * @protected
     */
    getScrollableContent() {
        return this.$container.find(this.options.selectorCustomScroll);
    }

    /**
     * Update modal state
     */
    update() {
        const isCustomScroll = $.fn.scroller && $.isCustomScroll && $.isCustomScroll();

        // Custom scroll
        if (this.visible) {
            // Find scrollable content which can be used for custom scroll
            const $scrollable = this.getScrollableContent();
            const $scrollableParent = $scrollable.scrollParent();

            if (isCustomScroll) {
                if ($scrollable.length) {
                    // Cache previous custom scroll element and position
                    const $prevScrollable = $('body').scroller('getScrollableContent');
                    const $prevScrollableParent = $prevScrollable.scrollParent();

                    this.$prevScrollableContent = $prevScrollable;
                    this.$prevScrollableParent = $prevScrollableParent;

                    // Get scroll position and immediatelly stop scrolling to prevent
                    // scroll change when modal is hidden
                    const lastScrollTop = $prevScrollableParent.scrollTop();
                    $prevScrollableParent.scrollTopInstant(lastScrollTop);
                    $prevScrollableParent.data('smooth-scroll-last-scroll', lastScrollTop);

                    // Use custom scroll
                    this.$container.addClass(this.options.classNameCustomScroll);
                    $('body').scroller('setScrollableContent', $scrollable);

                    // Reset scroll position to start
                    if (this.options.resetScrollOnClose) {
                        $scrollableParent.scrollTopInstant(0);
                    }

                    $('body').scroller('update');
                } else {
                    // Disable custom scrolling on main content
                    $('body').scroller('setDisabled', true);
                }
            } else {
                // Reset scroll position to start when there is no smooth scroll
                if (this.options.resetScrollOnClose) {
                    $scrollableParent.scrollTopInstant(0);
                }
            }
        }

        this.updateScrollableContent();
        this.updateComponents();

        // Enable custom scrolling on main content
        if (!this.visible && isCustomScroll) {
            // Find scrollable content
            const $scrollable = this.getScrollableContent();

            if ($scrollable.length) {
                $('body').scroller('unsetScrollableContent', $scrollable);

                this.$prevScrollableContent = null;
                this.$prevScrollableParent = null;
            } else {
                $('body').scroller('setDisabled', false);
            }
        }
    }

    /**
     * Unset scrollable content
     * This is used to allow to scroll to element while modal is still open
     *
     * @protected
     */
    unsetScrollable() {
        const isCustomScroll = $.fn.scroller && $.isCustomScroll && $.isCustomScroll();

        if (isCustomScroll) {
            // Find scrollable content
            const $scrollable = this.getScrollableContent();

            if ($scrollable.length) {
                $('body').scroller('unsetScrollableContent', $scrollable);

                this.$prevScrollableContent = null;
                this.$prevScrollableParent = null;
            } else {
                $('body').scroller('setDisabled', false);
            }
        } else {
            openModalCount = 0;
        }
    }

    /**
     * Update components which depend on element size
     *
     * @protected
     */
    updateComponents() {
        // Components
        if (this.visible) {
            if ($.fn.parallax) {
                this.$container.find('[data-plugin~="parallax"]').app().parallax('refresh');
            }
            if ($.fn.reveal) {
                if (this.$container.reveal('instance')) {
                    this.$container.revealReset();
                } else {
                    this.$container.reveal({
                        groupDistance: 0,
                        elementDistance: 0,
                        groupThreshold: 0,
                    });
                }
            }
        }
    }

    /**
     * To make sure scrolling works properly in modal we disable main content
     * scrolling with classname and we add 'padding-right' to the main content to
     * make sure it doesn't visually move because scrollbar disappears.
     *
     * @protected
     */
    updateScrollableContent() {
        $('html')
            .toggleClass(this.options.htmlScrollClassName, openModalCount > 0)
            .get(0).offsetWidth;
    }

    /**
     * Called before modal hide animation starts
     *
     * @protected
     */
    beforeModalHide() {
        this.$container.addClass('modal--animating-out');
    }

    /**
     * Called before modal show animation starts
     *
     * @protected
     */
    beforeModalShow() {
        const options = this.options;

        // Add classname to trigger element
        if (options.triggerActiveClassName) {
            this.$trigger.addClass(options.triggerActiveClassName);
        }

        // Update scrollbars, components, etc.
        this.update();

        this.$container.trigger(EVENT_OPEN, { instance: this });

        this.attachModalListeners();
    }

    /**
     * Called after modal has been hidden
     *
     * @protected
     */
    afterModalHide() {
        this.$container.removeClass('modal--animating-out');

        // Disable focus lock to allow focusing elements outside the modal
        // focusLock.off(this.$container.get(0));

        // Restore focus to element which was visible before modal was opened
        if (this.$focused.length && this.options.restoreFocus) {
            // Ignore if it was inside another modal because that could cause unintended scroll
            if (!this.$focused.closest('.modal').length) {
                this.$focused.focus();
            }
        }

        this.$focused = $();

        // Reset forms
        if (this.options.resetFormOnClose) {
            const $forms = this.$container.find('form');

            $forms.each((index, form) => {
                form.reset();
                $(form).find('input,textarea,select').not('[type="submit"],[type="button"]').change();
            });
        }

        // Update scrollbars, components, etc.
        this.update();

        // Reset reveal animations after modal has been closed
        if (this.options.resetRevealOnClose && $.fn.revealReset) {
            this.$container.revealReset();
        }

        // Event
        this.$container.trigger(EVENT_CLOSED, { instance: this });
    }

    /**
     * Called after modal has been shown
     *
     * @protected
     */
    afterModalShow() {
        if (openModalCount === 1) {
            this.$container.trigger(EVENT_OPENED, { instance: this });
        }

        // Trigger custom scroll udate to make sure 'sticky' works correctly
        const isCustomScroll = $.fn.scroller && $.isCustomScroll && $.isCustomScroll();

        if (isCustomScroll) {
            const $scrollable = this.$container.find(this.options.selectorCustomScroll);

            if ($scrollable.length) {
                $('body').scroller('update');
            }
        }
    }

    /**
     * Show modal
     *
     * @param {object} [$trigger] Trigger element, optional
     */
    show($trigger) {
        if (!this.visible) {
            const options = this.options;
            const animationName = options.animationNameIn;

            this.$focused = $(document.activeElement);
            this.$trigger = $trigger || this.$trigger;
            this.visible = true;

            // Counter
            openModalCount++;

            // Close previous modal
            if (options.onePerPage) {
                if (activeModal) {
                    activeModal.hide();
                }

                // Set active modal
                activeModal = this;
            }

            // We need to call focus without any delays, otherwise keyboard is not shown in iOS
            this.$container.removeClass('is-hidden');
            this.$container.addClass('is-invisible');

            this.setupFocus();

            // Make sure previous animation has completed
            this.$container.transitionstop(() => {
                // Make sure when 'beforeModalShow' is triggered modal is in the correct position
                // Triggering in the transition 'before' step doesn't quarantee that because of animation
                // stating state (eg. element is moved out of viewport when animating)
                this.$container.removeClass('is-hidden');
                this.$container.addClass('is-invisible');

                this.beforeModalShow();

                // Open new modal
                this.$container.transition(
                    animationName,
                    {
                        before: ($el) => $el.attr('aria-hidden', 'false'),
                    },
                    {
                        after: () => this.afterModalShow(),
                    },
                );
            });
        }
    }

    /**
     * Hide modal
     */
    hide() {
        if (this.visible) {
            if (this === activeModal) {
                activeModal = null;
            }

            const options = this.options;
            const animationName = options.animationNameOut;

            this.visible = false;
            openModalCount = Math.max(openModalCount - 1, 0);

            this.$container.transitionstop(() => {
                this.$container.transition(
                    animationName,
                    {
                        before: () => this.beforeModalHide(),
                        after: ($el) => $el.attr('aria-hidden', 'true'),
                    },
                    {
                        after: () => this.afterModalHide(),
                    },
                );

                if (options.triggerActiveClassName) {
                    this.$trigger.removeClass(options.triggerActiveClassName);
                }

                this.$container.trigger(EVENT_CLOSE, { instance: this });

                this.detachModalListeners();
            });
        }
    }

    /**
     * Attach modal event listeners
     *
     * @protected
     */
    attachModalListeners() {
        this.$container.on(`click.${this.namespace} returnkey.${this.namespace}`, this.options.closeSelector, debounce(this.hide.bind(this), 60));

        // If user clicks outside the modal then hide it
        if (this.options.autoClose) {
            $(document).on(`click.${this.namespace}`, this.handleDocumentClick.bind(this));
        }

        // If user clicks escape key then hide it
        if (this.options.keyboardClose) {
            $(document).on(`keydown.${this.namespace}`, this.handleDocumentKey.bind(this));
        }

        // On iOS when keyboard is shown browser performs scroll, but when keyboard is hidden scroll position is not reset
        // Workaround: save scroll position and restore when keyboard is closed
        this.$container.on(`focusin.${this.namespace}`, this.handleInputFocus.bind(this));
        this.$container.on(`focusout.${this.namespace}`, this.handleInputBlur.bind(this));
    }

    /**
     * Detach modal event listeners
     *
     * @protected
     */
    detachModalListeners() {
        this.$container.off(`click.${this.namespace} focusin.${this.namespace} focusout.${this.namespace}`);
        $(document).off(`click.${this.namespace} keydown.${this.namespace}`);
    }

    /**
     * Toggle modal visibility
     *
     * @param {object} [$trigger] Trigger element, optional
     */
    toggle($trigger) {
        if (this.visible) {
            this.hide();
        } else {
            this.show($trigger);
        }
    }

    /**
     * Clicking outside the modal or trigger should close this modal
     *
     * 1. If trigger is not inside the body anymore, then we can't detect whether it was inside the modal or not
     * 2. Clicking on close button is already handled
     * 3. When user clicks on ignore element, then that click is ignored
     *
     * @param {event} event Event
     * @protected
     */
    handleDocumentClick(event) {
        const $trigger = $(event.target);

        if (
            $trigger.closest('body').length && // 1.
            !$trigger.closest(this.$trigger).length && // 2.
            !$trigger.closest(this.$ignoreClick).length // 3.
        ) {
            this.hide();
        }
    }

    /**
     * Escape key closes this modal
     *
     * @param {event} event Event
     * @protected
     */
    handleDocumentKey(event) {
        if (event.which === 27 && !$(document.activeElement).is('input,textarea,select')) {
            this.hide();
        }
    }

    /**
     * On link click which has href with id of the modal, open modal
     *
     * @param {event} event Event
     * @protected
     */
    handleDocumentLinkClick(event) {
        if (!event.isDefaultPrevented()) {
            event.preventDefault();

            this.show($(event.currentTarget));
        }
    }

    /**
     * Start loading lazy loaded images
     *
     * @protected
     */
    loadImages() {
        $(document).off(`mouseover.${this.triggerNamespace} touchstart.${this.triggerNamespace}`);
        preload(this.$container);
    }

    /*
     * Inputs
     * ----------------------------------------------------
     */

    /**
     * Autofocus input
     * Focus modal for accessability, unless currently input is focused
     *
     * @protected
     */
    setupFocus() {
        // Enable focus lock to prevent user focusing element outside the modal
        focusLock.on(this.$container.get(0));

        if (!$(document.activeElement).is('input, textarea, select')) {
            const $focus = this.$container.find('[autofocus]').eq(0);

            if ($focus.length) {
                $focus.focus();
                this.handleInputFocus({ target: $focus.get(0) });
            } else {
                this.$container.focus();
            }
        }
    }

    /**
     * Save scroll position
     * On iOS when keyboard is shown browser performs scroll, but when keyboard is hidden scroll position is not reset
     *
     * @param {object} event Event
     * @protected
     */
    handleInputFocus(event) {
        if (detect.isIOS() && $(event.target).is('input,textarea,select')) {
            const isKeyboardVisible = window.innerHeight !== visualViewport.height;

            // Keyboard already visible, skip
            if (!isKeyboardVisible) {
                this._scrollBeforeInputFocus = $(window).scrollTop();
            }
        }
    }

    /**
     * Restore scroll position
     * On iOS when keyboard is shown browser performs scroll, but when keyboard is hidden scroll position is not reset
     *
     * @param {object} event Event
     * @protected
     */
    handleInputBlur(event) {
        if (detect.isIOS() && $(event.target).is('input,textarea,select')) {
            $(window).scrollTop(this._scrollBeforeInputFocus || 0);
        }
    }

    /*
     * Hash link click
     * Handles links to main content elements which are outside the modal
     * ----------------------------------------------------
     */

    /**
     * Returns element which is a target of hash link
     *
     * @param {object} event Event
     * @returns {object|null} Element is target is valid, otherwise null
     * @protected
     */
    getHashLinkTarget(event) {
        if (!event.isDefaultPrevented()) {
            const $link = $(event.target).closest('a');
            const hash = $link.attr('href').replace(/.*#/, '');

            if (hash && isValidSelector('#' + hash)) {
                const $target = $('#' + hash);

                // Make sure target is outisde the modal
                if ($target && $target.length && $target.closest(this.$container).length === 0) {
                    const boundingBox = $target.get(0).getBoundingClientRect();

                    if (boundingBox.width || boundingBox.height) {
                        // Make sure element is visible
                        const $pageScrollable = this.$prevScrollableParent || $('.js-page-content').scrollParent();

                        if ($pageScrollable && $target.scrollParent().is($pageScrollable)) {
                            // Link target is outside the modal; it's in previous scrollable content
                            return $target;
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Returns if modal is fullscreen
     *
     * @returns {boolean} True if is fullscreen, otherwise false
     * @protected
     */
    isFullScreen() {
        if (responsive.matches('sm-down') && MODAL_FULL_SCREEN_MOBILE) {
            return true;
        } else {
            const classNames = this.$container.attr('class').split(' ');
            return classNames.includes(MODAL_FULL_SCREEN_CLASSNAME);
        }
    }

    handleHashLinkClick(event) {
        const $target = this.getHashLinkTarget(event);

        if ($target) {
            event.preventDefault();

            // Link target is outside the modal; it's in previous scrollable content
            const $scrollable = this.$prevScrollableParent || $(window);
            const animationLinkTransitionIn = this.options.animationLinkTransitionIn;

            // Prevent .focus from changing scroll poition
            this.$focused = $();

            if (this.isFullScreen()) {
                this.unsetScrollable();
                this.hide();

                // Modal is fullscreen, user won't see content animation, use non-animated scroll
                $scrollable.scrollToElement($target, 0, false);
            } else if (animationLinkTransitionIn) {
                // CSS animations to show / hide background when clicking on a hash link
                this.$container.transition(
                    animationLinkTransitionIn,
                    {
                        // Make sure overlay is not hidden
                        after: ($container) => {
                            $container.addClass(`animation animation--${animationLinkTransitionIn} animation--${animationLinkTransitionIn}--active`);
                        },
                    },
                    () => {
                        this.unsetScrollable();
                        this.hide();

                        // Non-animated scroll
                        $scrollable.scrollToElement($target, 0, false);

                        // Remove classnames after modal has been hidden
                        this.$container.one(EVENT_CLOSED, () => {
                            this.$container.removeClass(`animation animation--${animationLinkTransitionIn} animation--${animationLinkTransitionIn}--active`);
                        });
                    },
                );
            } else {
                // Animated scroll after modal has closed
                this.$container.one(EVENT_CLOSED, () => {
                    $scrollable.scrollToElement($target);
                });

                this.hide();
            }
        }
    }
}

$.fn.modal = createPlugin(Modal, {
    api: ['show', 'hide', 'toggle', 'instance', 'unsetScrollable'], // list of methods available using .modal('METHOD_NAME')
});

$.fn.modalTrigger = createPlugin(function ($element, opts) {
    const href = $element.attr('href');
    const options = $.extend(
        {
            // Modal CSS selector, can be used instead of 'href'
            target: href && href.match(/^#[a-z0-9][a-z0-9-_]*$/) ? href : '',

            // Event name which will trigger modal, eg. 'mouseover', 'click'
            event: 'click returnkey',

            // jQuery plugin name which is used for modal element
            plugin: 'modal',

            // Optional selector which to use to detect event instead of element
            // to which modalTrigger is attached to
            selector: null,
        },
        opts,
    );

    if (options.event === 'mouseenter' && !detect.hasHoverSupport()) {
        options.event = 'click returnkey';
    }

    let eventName = options.event;

    $element.on(eventName, options.selector, (event) => {
        if (!event.isDefaultPrevented()) {
            event.preventDefault();

            const $target = $(options.target).eq(0);
            $target[options.plugin]('toggle', $element);
        }
    });
});

/**
 * Modal page plugin is used for modals which are separate pages
 * Attached automatically by modal-in transition components/ajax-page-loader/transitions/modal-in.js
 *
 * @param {object} $modal Modal element
 * @param {object} options Options
 * @param {string} options.title Page title before modal was opened
 */
$.fn.modalPage = createPlugin(function ($modal, options) {
    const pageUrl = document.location.href;
    const $close = $modal.find('.js-modal-close');

    // Remove anchor part of the link, it's needed only when modal is opened
    // as separate page (this plugin is not called when modal is loaded as separate page)
    // Ahchor links cause content to scroll which is not needed
    let closeHref = $close.attr('href');
    if (closeHref) {
        closeHref = closeHref.replace(/#.*/, '');
        $close.attr('href', closeHref);
    }

    $modal.on('click returnkey', '.js-modal-close', (event) => {
        // Prevent barba from changing page with transition
        event.preventDefault();
    });
    $modal.on('close.modal', () => {
        // When modal is hidden change page URL
        if (closeHref) {
            const size = barba.history.size;

            for (let i = size - 1; i >= 0; i--) {
                if (barba.history.get(i).url === pageUrl) {
                    barba.history.remove(i);

                    // If last item, then replace window history
                    if (i === size - 1) {
                        window.history.replaceState({}, '', closeHref);
                        document.title = options.title;
                    }
                    break;
                }
            }
        } else {
            // There is no close URL, remove last entry from history
            barba.history.remove();

            const historyItem = barba.history.get(barba.history.size - 1);
            if (historyItem) {
                window.history.replaceState({}, '', historyItem.url);
                document.title = options.title;
            }
        }
    });
});
