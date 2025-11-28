import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import debounce from 'lodash/debounce';
import ResponsiveComponent from 'components/responsive-component';
import { getThemeClassNames, setThemeClassNames } from 'util/jquery/theme-classnames';
import { getScrollPadding, getScrollMargin } from 'util/css/get-scroll-padding-margin';
import 'util/jquery/find-element';
import 'util/jquery/passive';
import uiEventQueue from 'util/parallax/queue';

/**
 * Themed element which changes color depending on
 * background behind it
 */
class Themed extends ResponsiveComponent {

    static get Defaults () {
        return $.extend({}, ResponsiveComponent.Defaults, {
            // Media query for which sticky slider is enabled, null if enabled for all resolutions
            // Eg. 'md-up'
            'enableMq': null,

            // Attribute on which theme is set
            'themeAttribute': 'data-themed-class',

            // Class which is added when element is above data-themed-disabled element
            'classDisabled': 'is-invisible',

            // Selector for element to measure
            'measureSelector': '.js-themed-measure',
        });
    }

    /**
     * Calculate if measure element is fixed or not
     *
     * @returns {boolean}
     * @protected
     */
    isMeasureFixed () {
        let $measure = this.$measure;

        while ($measure.length) {
            if ($measure.hasClass('page-content-wrapper')) {
                return false;
            } else if ($measure.css('position') === 'fixed') {
                return true;
            }
            $measure = $measure.parent();
        }

        return false;
    }

    /**
     * Initialize component
     *
     * @protected
     */
    init () {
        this.$sections = $(`[${ this.options.themeAttribute }]`);
        this.$measure = this.$container.findElement(this.options.measureSelector);
        this.$scrollParent = null;

        this.constraints = [];
        this.measureOffset = 0;
        this.theme = getThemeClassNames(this.$container);

        this.updateConstraints = debounce(this.updateConstraints.bind(this), 16);

        if (!this.$measure || !this.$measure.length) {
            this.$measure = this.$container;
        }
    }

    /**
     * Enable component
     * Component is enabled when all conditions are met
     *
     * @protected
     */
    enable () {
        if (super.enable()) {
            this.measureIsFixed = this.isMeasureFixed();

            $(document).on(`open.modal.${ this.ns } close.modal.${ this.ns }`, this.updateConstraints);
            uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);
        }
    }

    /**
     * Disable component
     * Component is enabled when any of the conditions are not met
     *
     * @protected
     */
    disable () {
        if (super.disable()) {
            $(document).off(`.${ this.ns }`);
            uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);

            if (this.$scrollParent) {
                this.$scrollParent.off(`.${ this.ns }`);
                this.$scrollParent.offpassive(`.${ this.ns }`);
            }
        }
    }

    /**
     * Returns element theme
     *
     * @param {*} $element
     */
    getTheme ($element) {
        // Use attribute
        let theme = $element.attr(this.options.themeAttribute);

        // Use classname
        if (theme === undefined || theme === '') {
            theme = getThemeClassNames($element).split(' ').filter((className) => className !== 'ui-background').join(' ');
        }

        return theme;
    }

    /**
     * Update constraints
     * Calculate element positions; when and which theme should be set
     *
     * @protected
     */
    updateConstraints () {
        const $sections = this.$sections;

        // We group items by group because elements on a page and elements
        // in modals overlay each other
        const groups = {};

        for (let i = 0; i < $sections.length; i++) {
            // Make sure it's still in DOM
            if ($sections.get(i).offsetParent) {
                const pageOffset = $sections.eq(i).pageOffset();
                const height = pageOffset.height;
                const top = pageOffset.scrollTop;
                const theme = this.getTheme($sections.eq(i));
                const scrollPadding = getScrollPadding($sections.eq(i))[0];
                const scrollMargin = getScrollMargin($sections.eq(i))[0];

                // If in modal make sure it's not animating out
                const $modal = $sections.eq(i).closest('.modal');

                if ($modal.length && $modal.hasClass('modal--animating-out')) {
                    continue;
                }

                // Add to constraints
                const current = {
                    '$section': $sections.eq(i),
                    'scrollFrom': top + scrollPadding - scrollMargin,
                    'scrollTo': top + height,
                    'theme': theme,
                    'disabled': $sections.eq(i).data('themeDisabled'),
                    'group': $modal.length ? $modal.namespace() : null,
                };

                if (!(current.group in groups)) {
                    groups[current.group] = [];
                }

                const group = groups[current.group];
                group.push(current);

                if (group.length > 1) {
                    const previous = group[group.length - 2];

                    // Two sections overlap
                    if (previous.scrollTo > current.scrollFrom) {
                        const previousZIndex = parseInt(previous.$section.data('z-index'), 10) || (parseInt(previous.$section.css('z-index'), 10) || 0);
                        const currentZIndex = parseInt(current.$section.data('z-index'), 10) || (parseInt(current.$section.css('z-index'), 10) || 0);

                        if (previousZIndex > currentZIndex) {
                            // Previous section is on top
                            current.scrollFrom = previous.scrollTo;
                        } else {
                            // Next section is on top
                            previous.scrollTo = current.scrollFrom;
                        }
                    } else {
                        // Make sure there are no gaps between sections
                        previous.scrollTo = current.scrollFrom;
                    }
                }
            }
        }

        // Find last group with namespace, only modals have namespaces, so last modal in theory should be above other modals
        const groupsArr = Object.values(groups);
        const constraints = this.constraints = groupsArr.findLast((group) => !!group[0].group) || groupsArr[0] || [];

        // Find scroll parent
        const $scrollParent = constraints.length ? constraints[0].$section.scrollParent() : $(window);

        if (constraints.length) {
            // Make sure constraints cover whole page
            constraints[0].scrollFrom = 0;
            constraints[constraints.length - 1].scrollTo = 99999;
        }

        if (this.measureIsFixed) {
            this.updateMeasureConstraints();
        }

        // Add event listeners
        if (!this.$scrollParent || !this.$scrollParent.is($scrollParent)) {
            this.$scrollParent = $scrollParent;

            if (this.$scrollParent) {
                this.$scrollParent.off(`.${ this.ns }`);
                this.$scrollParent.offpassive(`.${ this.ns }`);
            }

            if ($.isCustomScroll && $.isCustomScroll()) {
                $scrollParent.on(`scroll.${ this.ns }`, this.update.bind(this));
            } else {
                $scrollParent.onpassive(`scroll.${ this.ns }`, this.update.bind(this));
            }
        }

        this.update();
    }

    /**
     * Update measure constraints
     *
     * @protected
     */
    updateMeasureConstraints () {
        const targetBox = this.$measure.get(0).getBoundingClientRect();

        // Using math.max because fixed header moves out of viewport due to 'sticky' behaviour
        this.measureOffset = Math.max(0, targetBox.top) + targetBox.height / 2;
    }

    /**
     * Calculate and set theme
     *
     * @protected
     */
    update () {
        if (!this.measureIsFixed) {
            this.updateMeasureConstraints();
        }

        const constraints = this.constraints;

        if (constraints.length) {
            const scroll = this.$scrollParent.scrollTop();
            const classDisabled = this.options.classDisabled;
            const measureOffset = this.measureOffset;

            for (let i = 0; i < constraints.length; i++) {
                if (scroll >= constraints[i].scrollFrom - measureOffset && scroll < constraints[i].scrollTo - measureOffset) {
                    if (constraints[i].disabled) {
                        if (classDisabled) {
                            this.$container.addClass(classDisabled);
                        }
                    } else {
                        if (classDisabled) {
                            this.$container.removeClass(classDisabled);
                        }
                        this.setTheme(constraints[i].theme);
                    }

                    break;
                }
            }
        }
    }

    /**
     * Set theme
     *
     * @param {string} theme Theme name
     * @protected
     */
    setTheme (theme) {
        if (this.theme !== theme) {
            setThemeClassNames(this.$container, theme);
            this.theme = theme;
        }
    }
}

$.fn.themed = createPlugin(Themed);
