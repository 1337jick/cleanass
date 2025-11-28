import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import reduce from 'lodash/reduce';
import each from 'lodash/each';

import 'util/jquery/destroyed';
import detect from 'util/detect';

import { getThemeClassNames } from 'util/jquery/theme-classnames';
import ResponsiveComponent from 'components/responsive-component';

/**
 * Sticky header
 * When user scrolls down header scrolls up together with page content
 * When user scrolls up header scrolls into view from top, becomes fixed
 */
class StickyHeader extends ResponsiveComponent {
    static get Defaults() {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Enabled for all resolutions by default
            enableMq: null,

            collapsedClassName: 'header--collapsed',
            expandedClassName: '',

            // Number of pixels to move header out of viewport when it's not visible,
            // can be used if header has inner elements larger than header or a shadow
            negativeOffset: 1,

            // Number of pixels header won't collapse
            scrollOffset: 0,

            // Header is shown when scrolling up
            sticky: true,
        });
    }

    init() {
        this.height = 0;
        this.visible = true;
        this.collapsed = false;
        this.scrollPosition = 0;
        this.offsetPosition = 0;
        this.themeElements = {
            main: this.$container,
            left: this.$container.find('.js-header-left'),
            right: this.$container.find('.js-header-right'),
        };
        this.themeClassNames = {
            main: null,
            left: null,
            right: null,
        };
        this.isSticky = false;
        this.transform = 0;
        this.animation = null;
    }

    /**
     * Enable sticky header plugin
     * Add listeners, cache values
     *
     * @protected
     */
    enable() {
        if (super.enable()) {
            this.setSticky(true);

            // Update constraints
            this.handleResize();
            this.handleScroll();

            // Global events
            $(window).on(`resize.${this.ns}`, this.handleResize.bind(this)).on(`scroll.${this.ns}`, this.handleScroll.bind(this));
        }
    }

    /**
     * Disable sticky header plugin
     *
     * @protected
     */
    disable() {
        if (super.disable()) {
            $(window).add(document).off(`.${this.ns}`);
            this.setSticky(false);
        }
    }

    setSticky(isSticky) {
        this.isSticky = this.options.sticky && isSticky;

        if (!isSticky) {
            this.expand();
        } else if (!this.visible) {
            this.collapse();
        }
    }

    /**
     * Cache variables
     *
     * @protected
     */
    handleResize() {
        // On iOS we need to move header more to prevent it from being visible
        // due to semi-transparent adressbar
        const adjustment = Math.max(detect.isIOS() ? 20 : 1, this.options.negativeOffset);
        this.height = this.$container.outerHeight() + adjustment;
    }

    /**
     * Update header
     *
     * @protected
     */
    handleScroll() {
        const scrollOffset = this.options.scrollOffset;
        const scrollPositionNative = $(window).scrollTop();
        const scrollPosition = Math.max(0, scrollPositionNative - scrollOffset);
        const scrollDelta = scrollPosition - this.scrollPosition;
        const offsetPosition = Math.min(Math.max(this.offsetPosition + scrollDelta, 0), this.height);

        if (this.isSticky) {
            // Sticky header is enabled
            if (this.visible && offsetPosition === this.height) {
                // User scrolled down so that header is out of view, hide it
                this.collapse();
            }

            if (scrollPositionNative < 10 && this.collapsed) {
                // User scrolled to the top of the page, show expanded (normal) header
                this.expand();
            }

            // User scrolled, update header position
            this.setTransform(-offsetPosition);
        } else {
            // Sticky header is disabled
            // Different offset position since we don't calculate based on previous offset position
            let offsetPosition = Math.min(Math.max(scrollPosition, 0), this.height);

            // User scrolled, update header position
            this.setTransform(-offsetPosition);
        }

        this.offsetPosition = offsetPosition;
        this.scrollPosition = scrollPosition;
    }

    /**
     * Change header position
     *
     * @param {number} transform Amount of px header should be transformed
     * @protected
     */
    setTransform(transform) {
        if (this.transform !== transform) {
            this.visible = transform !== -this.height;
            this.transform = transform;
            this.$container.css('transform', `translateY(${transform}px)`);
        }
    }

    /**
     * Collapse header, making it smaller
     * When page is scrolled header may be smaller, this is what collapsed state is for
     *
     * @protected
     */
    collapse() {
        if (!this.collapsed) {
            this.collapsed = true;
            this.themeClassNames = reduce(
                this.themeElements,
                (classNames, $element, key) => {
                    classNames[key] = getThemeClassNames($element);

                    $element.removeClass(classNames[key]);

                    return classNames;
                },
                {},
            );

            this.$container.addClass(this.options.collapsedClassName).removeClass(this.options.expandedClassName);
        }
    }

    /**
     * Expand header, making it default size
     *
     * @protected
     */
    expand() {
        if (this.collapsed) {
            this.collapsed = false;

            this.$container.removeClass(this.options.collapsedClassName).addClass(this.options.expandedClassName);

            each(this.themeElements, ($element, key) => {
                $element.addClass(this.themeClassNames[key]);
            });
        }
    }
}

$.fn.stickyHeader = createPlugin(StickyHeader);
