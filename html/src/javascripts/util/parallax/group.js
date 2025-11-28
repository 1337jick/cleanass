/* global process */
import $ from 'common/jquery';
import namespace from 'util/namespace';

import enableConditional from 'util/enable-conditional';
import toPrecision from 'util/math/to-precision.mjs';
import size from 'util/viewport-size';

import processProperties from 'util/parallax/process-properties';
import isDifferent from 'util/parallax/is-different';
import getViewBoxElement from 'util/parallax/get-viewbox-element';
import getMeasureElement from 'util/parallax/get-measure-element';
import * as EASINGS from 'util/animation/easings';

const REGEX_KEYWOARDS = {
    parallaxFrom: [null, '100', '0'],
    parallaxTo: [null, '0', '100'],
};

const REGEX_CONSTRAINT_NAME = /parallax-(-?[\d.]+)(vw|vh|svh|lvh|dvh|px)?(-(-?[\d.]+))?(vw|vh|svh|lvh|dvh|px)?/i;

// CSS properties which can be set for will-change
const ACCELERATED_PROPERTIES = ['opacity', 'transform'];

// Properties which are used from the constraintsCache
const CONSTRAINT_PROPERTIES = ['elementSize', 'elementOffset', 'viewBoxSize', 'viewBoxOffset', 'viewportSize'];

/**
 * Parallax group is responsible for calculating and interpolating
 * single pattern or list of properties
 */
export default class ParallaxGroup {
    constructor(pattern, parent) {
        const options = (this.options = Object.assign({}, parent.options));
        this.$container = parent.$container;
        this.$scrollParent = parent.$scrollParent;

        this.ns = namespace();
        this.parent = parent;
        this.isEnabled = false;
        this.hasDynamicProperties = false;
        this.isInside = false;
        this.isInitCallbackCalled = false;

        // Debug specifically for this group
        this.groupDebug = false;

        // Cached constraints passed to `update` function
        // Used to minimiz recalculations
        this.constraintsCache = null;

        // Constraints
        this.constraints = null;

        // Easing, either a function or a null
        // easingName is for Debug
        this.easingName = null;
        this.easing = options.easing || null;

        // Clamp values
        this.clamp = options.clamp || false;

        // Callbacks
        this.updateCallback = null;
        this.enterCallback = null;
        this.leaveCallback = null;
        this.resetCallback = null;
        this.applyCallback = null;

        // List of properties parallax changes
        this.hwProperties = [];
        this.resetProperties = {};

        // Set pattern, name is used for Debug
        this.patternName = typeof pattern === 'string' ? pattern : '';
        this.pattern = pattern;

        // Points is a pattern split into separate values which can
        // be interpolated
        this.points = null;
        this.isError = false;

        // Interpolation position and values cached
        this.positionCache = 0;
        this.positionEasedCache = 0;
        this.interpolationCache = null;

        // Parallax function depends on innerWidth of offsetWidth properties
        this.dependsOnWidth = false;

        // Elements
        this.$viewBox = getViewBoxElement(this.$container, this.$scrollParent);
        this.$measure = getMeasureElement(this.$container, options.measureSelector);
    }

    /**
     * Initialize conditions
     *
     * @protected
     */
    init() {
        // Check if plugin is enabled
        this.conditional = enableConditional(this.$container, this.options, {
            enable: this.enable.bind(this),
            disable: this.disable.bind(this),
        });
    }

    /**
     * Returns true if group is valid
     * Group is invalid if it's disabled and can't be enabled
     *
     * @returns {boolean} True if group is valid, otherwise false
     */
    isValid() {
        return this.conditional.enabled || this.conditional.dynamic;
    }

    /**
     * Returns true if group is marked for debugging
     *
     * @returns {boolean} True if group should be debugged, otherwise false
     */
    isGroupDebug() {
        return this.groupDebug;
    }

    /**
     * Enable group
     *
     * @protected
     */
    enable() {
        if (!this.isEnabled) {
            this.isEnabled = true;
            this.parent.checkEnabled();
        }
    }

    /**
     * Disable group
     *
     * @protected
     */
    disable() {
        if (this.isEnabled) {
            this.isEnabled = false;
            this.parent.checkEnabled();
        }
    }

    /**
     * Position getter
     */
    get position() {
        return this.positionEasedCache;
    }

    /**
     * Interpolated value getter
     */
    get values() {
        return this.interpolationCache;
    }

    /**
     * Pattern setter
     *
     * @param {null|string|object|function} pattern Pattern name, pattern object or function which returns pattern object
     */
    set pattern(name) {
        let pattern = null;

        if ($.isPlainObject(name)) {
            this._pattern = pattern = name;
        } else if (typeof name === 'string') {
            if (name in $.fn.parallax.patterns) {
                // Pattern by name
                this._pattern = pattern = $.fn.parallax.patterns[name];
            } else {
                // Pattern doesn't exist
                this._pattern = null;
                throw new Error(`Parallax pattern "${name}" doesn't exist\n`, this.$container.get(0));
            }
        } else if (typeof name === 'function') {
            // A function which will be called each time an update is called
            this._pattern = pattern = name;
        }

        // Set conditions
        if (pattern) {
            const options = this.options;
            for (let key in options) {
                if (key in pattern) {
                    options[key] = pattern[key];
                }
            }
        }
    }

    /**
     * Returns pattern function or an object
     *
     * @returns {object|function|null} Pattern
     */
    get pattern() {
        return this._pattern;
    }

    /**
     * Easing setter
     *
     * @param {string|function|null} easing Easing function or easing function name
     */
    set easing(easing) {
        if (easing) {
            if (typeof easing === 'function') {
                this.easingName = easing.name;
                this._easing = easing;
            } else if (!EASINGS[easing]) {
                console.warn(`Parallax easing "${easing}" not found`);
            } else {
                this.easingName = easing;
                this._easing = EASINGS[easing];
            }
        } else {
            this.easingName = null;
            this._easing = null;
        }
    }

    /**
     * Easing getter
     *
     * @returns {function|null} Easing function or null if it's not set
     */
    get easing() {
        return this._easing;
    }

    /**
     * Returns list of properties parallax will change
     * and which can be hardware accelerated
     *
     * @returns {array} List of CSS property names
     */
    getHWAcceleratedProperties() {
        return this.hwProperties;
    }

    /**
     * Returns list of properties and values which are changed by
     * parallax and needs to be reset
     *
     * @returns {object} CSS properties for reset
     */
    getResetProperties() {
        return this.resetProperties;
    }

    /**
     * Process pattern options
     *
     * @param {object|function} pattern Pattern
     * @returns
     */
    process(pattern) {
        const points = [];
        const changedProperties = [];
        let options = null;

        if (typeof pattern === 'function') {
            const patternFnStr = pattern.toString();
            this.dependsOnWidth = patternFnStr.includes('innerWidth') || patternFnStr.includes('offsetWidth');

            this.hasDynamicProperties = true;
            options = pattern.apply(this, this.parent.datasetOptions);
        } else if ($.isPlainObject(pattern)) {
            options = pattern;

            if (!this.isInitCallbackCalled && typeof pattern.init === 'function') {
                this.isInitCallbackCalled = true;
                pattern.init.call(this);
            }

            if (typeof pattern.parallax === 'function') {
                const patternFnStr = pattern.parallax.toString();
                this.dependsOnWidth = patternFnStr.includes('innerWidth') || patternFnStr.includes('offsetWidth');

                this.hasDynamicProperties = true;
                options = Object.assign({}, options, pattern.parallax.apply(this, this.parent.datasetOptions));
            } else {
                // Since pattern is an object, nothing has changed, we
                // can just return same object
                if (this.points) {
                    return this.points;
                }
            }
        }

        for (let key in options) {
            const optionValue = options[key];

            if (optionValue) {
                let name = null;
                let value;

                if (key === 'debug') {
                    this.groupDebug = optionValue;
                } else if (key === 'easing') {
                    this.easing = optionValue;
                } else if (key === 'init' && !this.isInitCallbackCalled && typeof optionValue === 'function') {
                    this.isInitCallbackCalled = true;
                    optionValue.call(this);
                } else if (key === 'update' && typeof optionValue === 'function') {
                    this.updateCallback = optionValue.bind(this);
                } else if (key === 'enter' && typeof optionValue === 'function') {
                    this.enterCallback = optionValue.bind(this);
                } else if (key === 'leave' && typeof optionValue === 'function') {
                    this.leaveCallback = optionValue.bind(this);
                } else if (key === 'reset' && typeof optionValue === 'function') {
                    this.resetCallback = optionValue.bind(this);
                } else if (key === 'apply' && typeof optionValue === 'function') {
                    this.applyCallback = optionValue.bind(this);
                } else if (key === 'clamp') {
                    // Set settings property
                    this.clamp = !!optionValue;
                } else if (key in REGEX_KEYWOARDS) {
                    // Keyword
                    name = REGEX_KEYWOARDS[key];
                } else {
                    // data-parallax-0-100 -> [null, 0, 100]
                    // [null, viewportPosition, elementPosition]
                    name = key.match(REGEX_CONSTRAINT_NAME);
                }

                if (name) {
                    // eslint-disable-next-line
                    const [_all, viewportValue, viewportUnit, _elementValue, elementValue, elementUnit] = name;

                    if ($.isPlainObject(optionValue)) {
                        // Value didn't came from data-parallax- attribute, but from .parallax({...})
                        value = optionValue;
                    } else {
                        try {
                            // Try decoding JSON
                            value = JSON.parse(optionValue);
                        } catch (err) {
                            // @TODO Throw error???
                            value = {};
                        }
                    }

                    // Easing
                    const easingName = 'easing' in value ? value.easing : null;
                    let easing = easingName;

                    value = Object.assign({}, value);
                    delete(value.easing);

                    if (easing && typeof easing !== 'function') {
                        if (!EASINGS[easing]) {
                            console.warn(`Parallax easing "${ easing }" not found`);
                        } else {
                            easing = EASINGS[easing];
                        }
                    }

                    points.push({
                        viewport: parseFloat(viewportValue) / 100,
                        viewportUnit: viewportUnit ? viewportUnit.toLowerCase() : 'default',

                        // If there is no element unit then it's a percentage
                        element: elementValue ? (elementUnit && elementUnit.toLowerCase() !== 'default' ? parseFloat(elementValue) : parseFloat(elementValue) / 100) : null,
                        elementUnit: elementUnit ? elementUnit.toLowerCase() : 'default',
                        properties: processProperties(value),

                        // Easing, name is needed for Debugger
                        easing: easing,
                        easingName: typeof easingName === 'function' ? 'custom' : easingName,

                        // Value is set in `update`
                        scroll: null,
                    });

                    if (!changedProperties.length) {
                        for (let prop in value) {
                            changedProperties.push(prop);
                        }
                    }
                }
            }
        }

        // Filter out only properties which can be hardward accelerated
        this.hwProperties = changedProperties.filter((property) => ACCELERATED_PROPERTIES.includes(property));

        // Convert properties to object which can be passed into jQuery `.css(...)`
        this.resetProperties = changedProperties.reduce((styles, name) => {
            styles[name] = '';
            return styles;
        }, {});

        if ((this.options.debug || this.groupDebug) && process.env.NODE_ENV === 'development') {
            // console.log('Parallax group config\n\tfrom:', options, '\n\tto points:', points, '\n\telement:', this.$container.get(0)); // eslint-disable-line
        }

        if (points.length >= 2) {
            if (this.validatePoints(points, pattern, options)) {
                return points;
            } else {
                return null;
            }
        } else {
            console.error('Parallax plugin failed to process group configuration\n\tfor:', this.patternName || pattern, '\n\toptions:', options, '\n\telement:', this.$container.get(0), '\n\tpoints:', points);
            return null;
        }
    }

    /**
     * Validate that all properties match and string representation without values
     * are the same, this is needed to prevent typos
     *
     * @param {array} points Points
     * @returns {boolean} True if points are valid, otherwise false
     * @protected
     */
    validatePoints(points, pattern, patternOptions) {
        const propNames = [];
        const propStrings = {};

        for (let i = 0; i < points.length; i++) {
            const properties = points[i].properties;

            if (i === 0) {
                for (let k = 0; k < properties.length; k++) {
                    propNames.push(properties[k].property);
                    propStrings[properties[k].property] = properties[k].string.join('...');
                }
            } else {
                if (properties.length !== propNames.length) {
                    console.error('Parallax plugin property mismatch\n\tfor:', this.patternName || pattern, '\n\toptions:', patternOptions, '\n\telement:', this.$container.get(0));
                    return false;
                } else {
                    for (let k = 0; k < properties.length; k++) {
                        // Check property name
                        if (!propNames.includes(properties[k].property)) {
                            console.error('Parallax plugin property mismatch', '\n\texpected:', propNames[k], '\n\treceived:', properties[k].property, '\n\tfor:', this.patternName || pattern, '\n\toptions:', patternOptions, '\n\telement:', this.$container.get(0));
                            return false;
                        }

                        // Check string representation
                        if (propStrings[properties[k].property] !== properties[k].string.join('...')) {
                            console.error(
                                'Parallax plugin property value mismatch',
                                '\n\texpected:',
                                propStrings[properties[k].property],
                                '\n\treceived:',
                                properties[k].string.join('...'),
                                '\n\tfor:',
                                this.patternName || pattern,
                                '\n\toptions:',
                                patternOptions,
                                '\n\telement:',
                                this.$container.get(0),
                            );
                            return false;
                        }
                    }
                }
            }
        }

        return true;
    }

    /**
     * Calculate and return constraints
     *
     * @returns {object} Constraints
     * @protected
     */
    getConstraints() {
        const $measure = this.$measure;
        const elementBox = $measure.pageOffset();
        const $viewBox = this.$viewBox;
        const viewBoxBox = $viewBox ? $viewBox.pageOffset() : null;

        const constraints = {
            elementSize: elementBox.scrollHeight,
            elementOffset: toPrecision(elementBox.scrollTop, 1),
            viewBoxSize: viewBoxBox ? viewBoxBox.scrollHeight : null,
            viewBoxOffset: viewBoxBox ? toPrecision(viewBoxBox.scrollTop, 1) : null,
            viewportSize: elementBox.scrollViewportSize,
            viewportWidth: window.innerWidth,
            viewportSizeList: null,
        };

        // Calculate viewport sizes
        if (elementBox.scrollViewportNatural) {
            // vh
            constraints.viewportSizeList = {
                default: size.svh() * 100,
                vh: window.innerHeight,
                vw: window.innerWidth,
                svh: size.svh() * 100,
                dvh: size.dvh() * 100,
                lvh: size.lvh() * 100,
            };
        } else {
            // vw
            constraints.viewportSizeList = {
                // vh and vw are reverse
                default: window.innerWidth,
                vw: window.innerHeight,
                vh: window.innerWidth,
                svh: window.innerWidth,
                dvh: window.innerWidth,
                lvh: window.innerWidth,
            };
        }

        return constraints;
    }

    /**
     * Update constraints
     *
     * @protcted
     */
    update() {
        const constraints = this.getConstraints();
        const watchPropertyChanges = (this.dependsOnWidth ? ['viewportWidth'] : []).concat(CONSTRAINT_PROPERTIES);

        if (!isDifferent(constraints, this.constraintsCache, watchPropertyChanges)) return;
        this.constraintsCache = constraints;

        const { elementSize, elementOffset, viewBoxSize, viewBoxOffset, viewportSize, viewportSizeList } = constraints;
        const points = (this.points = this.process(this.pattern));

        this.isError = !points;
        if (this.isError) return;

        let from = Infinity;
        let to = -Infinity;

        for (let i = 0; i < points.length; i++) {
            const point = points[i];
            let scroll;
            let pointOffset = 0;

            if (point.viewportUnit === 'px') {
                pointOffset = point.viewport * 100;
            } else {
                pointOffset = point.viewport * viewportSizeList[point.viewportUnit];
            }

            if (point.element === null) {
                // Absolute, relative to page
                scroll = Math.round(pointOffset);
            } else {
                if (point.elementUnit === 'default') {
                    scroll = Math.round(elementSize * point.element + elementOffset - pointOffset);
                } else if (point.elementUnit === 'px') {
                    scroll = Math.round(point.element + elementOffset - pointOffset);
                } else {
                    scroll = Math.round(viewportSizeList[point.elementUnit] * point.element + elementOffset - pointOffset);
                }
            }

            from = Math.min(from, scroll);
            to = Math.max(to, scroll);

            // Scroll position
            point.scroll = scroll;
        }

        points.sort((a, b) => a.scroll - b.scroll);

        // Local constraints
        const viewAdjustment = Math.max(viewportSize, viewBoxSize);

        this.constraints = {
            from: from,
            to: to,
            viewFrom: viewBoxSize ? viewBoxOffset - viewAdjustment : null,
            viewTo: viewBoxSize ? viewBoxOffset + viewAdjustment : null,
            elementSize: elementSize,
        };

        // Adjust view for sticky size
        if (this.constraints.viewFrom || this.constraints.viewTo) {
            const $sticky = this.$measure.closest('[data-scroll-sticky], [data-native-sticky]');

            if ($sticky.length) {
                const $stickyWrapper = $($sticky.attr('data-scroll-target'));

                if ($stickyWrapper.length) {
                    const stickyContentHeight = $sticky.outerHeight();
                    const stickyWrapperHeight = $stickyWrapper.outerHeight();

                    this.constraints.viewTo += stickyWrapperHeight - stickyContentHeight;
                }
            }
        }
    }

    /**
     * Interpolate between points and return CSS properties
     *
     * @param {number} scroll Scroll position
     * @returns {object} CSS properties
     */
    interpolate(scroll) {
        // Could be already destroyed
        if (!this.constraints) return {};

        const easing = this.easing;
        let position = this.getPositionFromScroll(scroll); // from 0 -> 1
        let positionEased = position;

        if ((position < 0 || position > 1) && this.isInside) {
            this.triggerLeave();
        } else if (position >= 0 && position <= 1 && !this.isInside) {
            this.triggerEnter();
        }

        // Clamp position
        if (this.clamp) {
            position = positionEased = Math.min(1, Math.max(0, position));
        }

        // Resolve position using easing
        if (easing) {
            positionEased = easing(null, positionEased, 0, 1, 1);
        }

        // Cache
        this.positionCache = position;

        // Use cache if possible
        if (this.positionEasedCache === positionEased && this.interpolationCache) {
            return this.interpolationCache;
        } else {
            this.positionEasedCache = positionEased;

            const scroll = this.getScrollFromPosition(positionEased);
            const points = this.points;

            if (points) {
                const properties = {};

                // Find two closes points to the scroll position
                let from = points[0];
                let to = points[points.length - 1];

                for (let i = 1; i < points.length - 1; i++) {
                    if (points[i].scroll >= scroll) {
                        to = points[i];
                        break;
                    } else {
                        from = points[i];
                    }
                }

                const fromProperties = from.properties;
                const toProperties = to.properties;

                // Recalculate position in range of these two points
                const fromPosition = this.getPositionFromScroll(from.scroll);
                const toPosition = this.getPositionFromScroll(to.scroll);
                let adjustedPosition = (positionEased - fromPosition) / (toPosition - fromPosition);

                // Per-point easing
                if (from.easing) {
                    adjustedPosition = from.easing(null, adjustedPosition, 0, 1, 1);
                }

                for (let i = 0, ii = fromProperties.length; i < ii; i++) {
                    let valuesFrom = fromProperties[i].values;
                    let valuesTo = toProperties[i].values;
                    let out = [fromProperties[i].string[0]];

                    if (valuesFrom.length) {
                        // Numeric value interpolation
                        for (let k = 0, kk = valuesFrom.length; k < kk; k++) {
                            const valueInterpolated = (valuesTo[k] - valuesFrom[k]) * adjustedPosition + valuesFrom[k];
                            const valueRounded =
                                Math.abs(valuesTo[k] - valueInterpolated) < 0.0001 ? valuesTo[k] :
                                Math.abs(valuesFrom[k] - valueInterpolated) < 0.0001 ? valuesFrom[k] :
                                Math.round(valueInterpolated * 10000) / 10000;

                            out.push(valueRounded);
                            out.push(fromProperties[i].string[k + 1]);
                        }
                    } else {
                        // String (eg. "block" for display), can't be interpolated, when we go over 50% then change to target string value
                        if (adjustedPosition > 0.5) {
                            out = [toProperties[i].string[0]];
                        }
                    }

                    properties[fromProperties[i].property] = out.join('');
                }

                this.interpolationCache = properties;
                return properties;
            } else {
                return {};
            }
        }
    }

    /**
     * Returns true if group is in view to the user, otherwise false
     *
     * @param {number} scroll Scroll position
     * @returns {boolean} True if group s in view, otherwise false
     */
    isInView(scroll) {
        const constraints = this.constraints;

        if (constraints) {
            return constraints.viewFrom !== null ? scroll >= constraints.viewFrom && scroll <= constraints.viewTo : true;
        } else {
            return false;
        }
    }

    /**
     * Returns position from scroll
     *
     * @param {number} scroll Scroll position in pixels
     * @returns {number} Position from 0 to 1
     * @protected
     */
    getPositionFromScroll(scroll) {
        const constraints = this.constraints;
        return (scroll - constraints.from) / (constraints.to - constraints.from);
    }

    /**
     * Returns scroll from position
     *
     * @param {number} position Position from 0 to 1
     * @returns {number} Scroll position in pixels
     * @protected
     */
    getScrollFromPosition(position) {
        const constraints = this.constraints;
        return position * (constraints.to - constraints.from) + constraints.from;
    }

    /**
     * Trigger update callback
     */
    triggerUpdate() {
        if (this.updateCallback) {
            this.updateCallback(this);
        }
    }

    /**
     * Trigger enter callback
     */
    triggerEnter() {
        if (!this.isInside) {
            this.isInside = true;

            if (this.enterCallback) {
                this.enterCallback(this);
            }
        }
    }

    /**
     * Trigger leave callback
     */
    triggerLeave() {
        if (this.isInside) {
            this.isInside = false;

            if (this.leaveCallback) {
                this.leaveCallback(this);
            }
        }
    }

    /**
     * Trigger reset callback
     */
    triggerReset() {
        // Reset cache if properties are dynamic
        if (this.interpolationCache && this.hasDynamicProperties) {
            this.interpolationCache = null;
        }

        if (this.resetCallback) {
            this.resetCallback(this);
        }
    }

    /**
     * Trigger apply callback
     */
    triggerApply() {
        if (this.applyCallback) {
            this.applyCallback(this);
        }
    }
}

/**
 * Test configuration property if it's a valid property for a group
 *
 * @param {string} key Property name
 * @param {string} value Property value
 * @returns {boolean} True if property is valid, otherwise false
 */
ParallaxGroup.testProperty = function (key, value) {
    return !!((key in REGEX_KEYWOARDS && value) || key.match(REGEX_CONSTRAINT_NAME));
};
