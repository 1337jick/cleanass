import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

import responsive from 'util/responsive';
import 'util/jquery/destroyed';
import 'util/jquery/passive';
import 'util/jquery/scroll-parent';
import 'util/jquery/on-precise-scroll';

import PropertyAnimation from 'util/animation/property-animation';

import uiEventQueue from 'util/parallax/queue';
import ParallaxGroup from 'util/parallax/group';

const PARALLAX_MOBILE_SMOOTH_LERP = 0.15;

/**
 * Element parallax effect
 *
 * Attributes:
 *     data-parallax-VIEWPORT_POSITION-ELEMENT_POSITION="JSON_OBJECT_WITH_CSS_VALUES"
 *
 * Example:
 *     <div
 *         data-plugin="parallax"
 *         data-parallax-0-0='{"opacity": 0}'
 *         data-parallax-50-50='{"opacity": 1}'
 *     >
 *
 * Sticky example:
 *     <div
 *         data-plugin="parallax"
 *         data-parallax-0svh='{"transform": "translateY(0svh)"}'
 *         data-parallax-100svh='{"transform": "translateY(100svh)"}'
 *     >
 *
 * Pattern example:
 *     <div
 *         data-plugin="parallax"
 *         data-parallax-pattern='imageMove imageScale'
 *     >
 */
export default class Parallax {
    static get Defaults() {
        return {
            parallaxPattern: null,
            parallaxFrom: null,
            parallaxTo: null,

            // Prevent values from going over or under
            clamp: false,

            // CSS selector for element relative to which element position and size will be calculated
            measureSelector: null,

            // Easing name which to use for progress
            easing: null,

            // Smooth scroll position using lerp on mobile devices
            mobileSmooth: false,

            // Media query name in which parallax is enabled
            // In HTML: data-parallax-enable-mq="md-up"
            enableMq: 'md-up',

            // Enabled when reduced motion OS setting is detected
            // In HTML: data-parallax-enable-reduced-motion="false"
            enableReducedMotion: false,

            // Enabled for touch devices
            // In HTML: data-parallax-enable-touch="true"
            enableTouch: true,

            // Enabled for hover / non-touch devices
            // In HTML: data-parallax-enable-hover="true"
            enableHover: true,

            // Enable when there is smooth scrolling
            // In HTML: data-parallax-enable-smooth-scroll="true"
            enableSmoothScroll: true,

            // Enable when there is no smooth scrolling
            // In HTML: data-parallax-enable-not-smooth-scroll="true"
            enableNotSmoothScroll: true,

            // Enable for mobile safari
            // In HTML: data-parallax-enable-mobile-safari="true"
            enableMobileSafari: true,

            // Show debug bar with information
            debug: false,
        };
    }

    constructor(container, opts) {
        const options = (this.options = $.extend({}, this.constructor.Defaults, opts));
        const $container = (this.$container = $(container));

        this.datasetOptions = $.extend({}, options, $container.get(0).dataset);
        this.$scrollParent = $container.parent().scrollParent();

        this.isEnabled = false;
        this.inView = true;

        this.scroll = 0;
        this.smoothScroll = null;

        this.resetProperties = this.resetProperties.bind(this);
        this.updateConstraints = this.updateConstraints.bind(this);
        this.updateScroll = this.updateScroll.bind(this);
        this.updateScrollForced = this.updateScrollForced.bind(this);
        this.update = this.update.bind(this);

        // Toggle CSS visibility, is off on mobile
        this.toggleCSSVisibility = true;

        // Create an initialize groups
        this.groups = [];
        this.processConfigurationIntoGroups(this.datasetOptions);

        if (this.groups.length) {
            // Destroy when element is removed
            this.$container.on('destroyed', this.destroy.bind(this));
        } else {
            this.destroy();
        }
    }

    /**
     * Initialize debug
     *
     * @protected
     */
    initDebug() {
        const hasGroupDebug = this.groups.some((group) => group.isGroupDebug());

        if (this.groups.length && (this.options.debug || hasGroupDebug) && Parallax.Debug) {
            this.debug = new Parallax.Debug(this);
        }
    }

    /**
     * Check if any of the groups are enabled
     * and call `enable` or `disable`
     *
     * @protected
     */
    checkEnabled() {
        const groups = this.groups || [];
        let isEnabled = false;

        for (let i = 0; i < groups.length; i++) {
            if (groups[i].isEnabled) {
                isEnabled = true;
            }
        }

        if (this.isEnabled !== isEnabled) {
            if (isEnabled) {
                this.enable();
            } else {
                this.disable();
            }

            uiEventQueue.schedule();
        }
    }

    /**
     * Remove group
     *
     * @param {object} group Group
     */
    removeGroup(group) {
        const index = this.groups.indexOf(group);

        if (index !== -1) {
            this.groups.splice(index, 1);
        }

        if (!this.groups.length) {
            this.destroy();
        }
    }

    /**
     * Enable component
     *
     * @returns {boolean} True if component was enabled, otherwise false
     */
    enable() {
        const isMobile = responsive.matches('sm-down');

        uiEventQueue.add(uiEventQueue.QUEUE_RESET, this.resetProperties);
        uiEventQueue.add(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);
        uiEventQueue.add(uiEventQueue.QUEUE_APPLY, this.updateScrollForced);

        if (this.options.mobileSmooth && isMobile) {
            this.smoothScroll = new PropertyAnimation(this.scroll, {
                strength: typeof this.options.mobileSmooth === 'number' ? this.options.mobileSmooth : PARALLAX_MOBILE_SMOOTH_LERP,
                precision: 0.25, // 0.25px
                update: this.update,
            });
        }

        this.toggleCSSVisibility = !isMobile;
        this.detachScroll = this.$scrollParent.onPreciseScroll(this.updateScroll);

        this.updateConstraints();
        this.initDebug();
        this.isEnabled = true;
    }

    /**
     * Disable component
     *
     * @returns {boolean} True if component was disabled, otherwise false
     */
    disable() {
        if (this.isEnabled) {
            uiEventQueue.remove(uiEventQueue.QUEUE_RESET, this.resetProperties);
            uiEventQueue.remove(uiEventQueue.QUEUE_MEASURE, this.updateConstraints);
            uiEventQueue.remove(uiEventQueue.QUEUE_APPLY, this.updateScrollForced);

            if (this.smoothScroll) {
                this.smoothScroll.destroy();
                this.smoothScroll = null;
            }

            this.detachScroll();
            this.resetProperties();
            this.isEnabled = false;

            // Reset visibility state
            if (this.toggleCSSVisibility) {
                this.$container.css('visibility', '');
            }
        }
    }

    /**
     * Destructor
     *
     * @protected
     */
    destroy() {
        if (this.$container) {
            this.disable();
            this.$container.removeData('parallaxEffect');
            this.$container = this.groups = this.options = null;
        }
    }

    /**
     * Update parallax
     */
    refresh() {
        if (this.isEnabled) {
            this.resetProperties();
            this.updateConstraints();
            this.updateScrollForced();
        }
    }

    /**
     * Reset parallax
     */
    reset() {
        uiEventQueue.run();
    }

    /**
     * Convert configuration into list of parallax groups
     *
     * @param {object} dataset Data attribute values
     * @returns {array} Groups
     * @protected
     */
    processConfigurationIntoGroups(dataset) {
        const groups = (this.groups = []);

        if (dataset.parallaxPattern) {
            const patterns = dataset.parallaxPattern.trim().split(' ');

            for (let i = 0; i < patterns.length; i++) {
                const pattern = patterns[i].trim();
                if (pattern) {
                    groups.push(new ParallaxGroup(patterns[i], this));
                }
            }
        }

        // Check if there are any properties
        let hasParallaxProperties = false;

        for (let key in dataset) {
            if (ParallaxGroup.testProperty(key, dataset[key])) {
                hasParallaxProperties = true;
                break;
            }
        }

        if (hasParallaxProperties) {
            groups.push(new ParallaxGroup(dataset, this));
        }

        if (!groups.length) {
            console.error('Parallax plugin missing patterns or failed to process configuration\n\tfor:', dataset, '\n\t', this.$container);
        } else {
            const validGroups = [];

            // Initialize groups and filter out all invalid ones
            for (let i = 0; i < groups.length; i++) {
                groups[i].init();

                if (groups[i].isValid()) {
                    validGroups.push(groups[i]);
                }
            }

            this.groups = validGroups;
        }
    }

    /**
     * Reset applied CSS properties
     *
     * @protected
     */
    resetProperties() {
        this.$container.css(this.getResetProperties());
    }

    /**
     * Update constraints
     * Calculates element position, size, when it will be visible in viewport
     *
     * @protected
     */
    updateConstraints() {
        // It's possible this plugin is already destroyed
        if (!this.$container) return;
        this.resetProperties();

        // Update constraints
        const groups = this.groups;

        for (let i = 0; i < groups.length; i++) {
            if (groups[i].isEnabled) {
                groups[i].triggerApply();
                groups[i].update();
            }
        }
    }

    /**
     * Returns list of CSS properties which needs to be reset
     *
     * @returns {object} CSS properties with values
     */
    getResetProperties() {
        const properties = {};
        const groups = this.groups;

        for (let i = 0; i < groups.length; i++) {
            if (groups[i].isEnabled) {
                groups[i].triggerReset();
            }

            Object.assign(properties, groups[i].getResetProperties());
        }

        return properties;
    }

    /**
     * Update scroll position
     *
     * @protected
     */
    updateScroll() {
        this.scroll = Math.max(0, this.$scrollParent.scrollTop());

        if (this.smoothScroll) {
            this.smoothScroll.set(this.scroll);
        } else {
            // There's no smooth scrolling, call immediatelly
            this.update();
        }
    }

    /**
     * Update scroll position, making sure it's applied
     */
    updateScrollForced() {
        this.scroll = Math.max(0, this.$scrollParent.scrollTop());

        if (this.smoothScroll) {
            this.smoothScroll.set(this.scroll);
        }

        this.update();
    }

    /**
     * Update parallax
     *
     * @protected
     */
    update() {
        if (this.isEnabled) {
            const scroll = this.smoothScroll ? this.smoothScroll.get() : this.scroll;
            const groups = this.groups;
            let inView = false;

            for (let i = 0; i < groups.length; i++) {
                if (groups[i].isEnabled) {
                    if (groups[i].isInView(scroll)) {
                        inView = true;
                    } else {
                        groups[i].triggerLeave();
                    }
                }
            }

            if (inView) {
                // Update styles
                const styles = {};

                if (this.toggleCSSVisibility) {
                    // Show element since it's inside viewBox element, unless values overwrites visibility
                    styles.visibility = '';
                }

                // Interpolate all groups to get CSS properties
                for (let i = 0; i < groups.length; i++) {
                    if (groups[i].isEnabled) {
                        // Interpolate position and styles from scroll position
                        const groupStyles = groups[i].interpolate(scroll);

                        // Trigger update event
                        groups[i].triggerUpdate();

                        for (let key in groupStyles) {
                            if (key === 'progress') {
                                // Don't do anything, it's fake property
                            } else if (key === 'transform' && styles[key]) {
                                // Concatanate transforms
                                styles[key] += ' ' + groupStyles[key];
                            } else if (key === 'opacity') {
                                // Multiply opacity
                                if (!(key in styles)) {
                                    styles[key] = 1;
                                }
                                styles[key] = styles[key] * parseFloat(groupStyles[key]);
                            } else {
                                // Overwrite all other properties
                                styles[key] = groupStyles[key];
                            }
                        }
                    }
                }

                this.$container.css(styles);
            } else if (this.inView && this.toggleCSSVisibility) {
                // Hide element since if viewBox element is section it may not have overflow hidden
                this.$container.css('visibility', 'hidden');
            }

            this.inView = inView;
        }

        if (this.debug && this.debug.update) {
            this.debug.update();
        }
    }
}

$.fn.parallax = createPlugin(Parallax, {
    namespace: 'parallax',
});

$.fn.parallax.patterns = {};
