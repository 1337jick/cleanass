import lerp from 'util/math/lerp.mjs';

const TYPE_COLOR = 1;
const TYPE_NUMBER = 2;
const TYPE_OBJECT = 3;
const TYPE_ARRAY = 4;

const MODE_MANUAL = 0;
const MODE_AUTO = 1;

/**
 * Class to animate a value
 *
 * If `update` parameter is set or `autorun` is `true`, then uses
 * requestAnimationFrame to animate, otherwise manually .update(deltaTime)
 * need to be called
 *
 * @example
 *     const animated = new PropertyAnimation(100, {
 *         update: () => console.log(value);
 *     });
 *     animated.set(200);
 */
export default class PropertyAnimation {
    static get Defaults() {
        return {
            // How fast value changes
            strength: 0.05,

            // Easing 'lerp' or 'linear'
            easing: 'lerp',

            // Animation duration if easing is linear
            duration: 350,

            // Update callback, function which is called when value changes
            update: null,

            // How precise values should be, this affects how often
            // callback is called
            precision: null, // 0.001,

            // Run animation automatically, if false then animation will need to be run manually
            // by calling .update(deltaTime)
            autorun: null, // (true | false)
        };
    }

    constructor(value, options = {}) {
        options = $.extend({}, this.constructor.Defaults, options);

        this.type = this.getType(value);
        this.strength = options.strength;
        this.easing = options.easing;
        this.duration = options.duration;
        this.precision = options.precision !== null ? options.precision : this.type === TYPE_COLOR ? 1 / 256 : 0.001;
        this.completed = true;

        // Callback function
        this.updateCallback = options.update;

        // requestAnimationFrame handle and last time update was called
        this.rafHandle = null;
        this.timeLast = 0;

        // Mode determines if loop should be run automatically or manually
        this.mode = options.autorun !== null ? (options.autorun ? MODE_AUTO : MODE_MANUAL) : this.updateCallback ? MODE_AUTO : MODE_MANUAL;

        this.update = this.update.bind(this);

        this.value = {
            start: this.normalize(value),
            current: this.normalize(value),
            target: this.normalize(value),
            keys: this.type === TYPE_OBJECT ? Object.keys(value) : [],
        };
    }

    /**
     * Destructor
     */
    destroy() {
        this.updateCallback = null;

        if (this.rafHandle) {
            cancelAnimationFrame(this.rafHandle);
        }
    }

    /**
     * Change strength of animation
     * Used only for 'lerp' animation
     *
     * @param {number} stength Strength
     */
    setStrength(stength) {
        this.strength = stength;
    }

    /**
     * Change duration of animation
     * Used only for 'linear' animation
     *
     * @param {number} duration Duration in ms
     */
    setDuration(duration) {
        this.duration = duration;
    }

    /**
     * Returns value type
     *
     * @param {any} value Value
     * @returns {number} Type enum
     */
    getType(value) {
        return typeof value === 'string' ? TYPE_COLOR : typeof value === 'number' ? TYPE_NUMBER : Array.isArray(value) ? TYPE_ARRAY : TYPE_OBJECT;
    }

    /**
     * Normalize value
     *
     * @param {any} value Value
     * @param {any} prev Previous value
     * @returns {any} Normalized value
     */
    normalize(value, prev) {
        const type = this.type;

        if (type === TYPE_COLOR) {
            return value;
        } else if (type === TYPE_OBJECT) {
            return $.extend({}, prev || {}, value);
        } else if (type === TYPE_ARRAY) {
            return [].concat(value);
        } else if (type === TYPE_NUMBER) {
            return value;
        }
    }

    /**
     * Set value
     *
     * @public
     * @param {any} value
     */
    set(value) {
        const start = this.normalize(this.value.target);
        const target = this.normalize(value, this.value.target);

        if (this.value.target !== target && start !== target) {
            this.completed = false;
            this.value.start = start;
            this.value.target = target;

            if (this.mode === MODE_AUTO && !this.rafHandle) {
                this.timeLast = Date.now();
                this.rafHandle = requestAnimationFrame(this.update);
            }
        }
    }

    /**
     * Reset value
     *
     * @public
     * @param {any} value
     */
    reset(value) {
        this.set(value);
        this.value.start = this.normalize(this.value.target);
        this.value.target = this.normalize(value, this.value.target);
        this.value.current = this.normalize(value, this.value.current);

        if (this.rafHandle) {
            cancelAnimationFrame(this.rafHandle);
            this.rafHandle = null;
        }
        if (this.updateCallback) {
            this.updateCallback(this.value.current);
        }
    }

    /**
     * Returns current value
     *
     * @public
     * @returns {any} Value
     */
    get() {
        return this.value.current;
    }

    /**
     * Returns target value
     *
     * @public
     * @returns {any} Value
     */
    getTarget() {
        return this.value.target;
    }

    /**
     * Update animation
     *
     * @public
     * @param {number} [deltaTime] Delta time
     * @returns {boolean} True if value changed, otherwise false
     */
    update(deltaTime = null) {
        this.rafHandle = null;

        if (!this.completed) {
            const now = Date.now();
            const dt = this.mode === MODE_AUTO || deltaTime === null ? now - this.timeLast : deltaTime;

            this.timeLast = now;
            this.constructor.transforms[this.type].call(this, dt);

            if (!this.completed && this.mode === MODE_AUTO) {
                this.rafHandle = requestAnimationFrame(this.update);
            }

            if (this.updateCallback) {
                this.updateCallback(this.value.current);
            }

            return true;
        } else {
            return false;
        }
    }
}

PropertyAnimation.easings = {
    linear(start, current, target, deltaTime) {
        const delta = ((target - start) / this.duration) * (deltaTime || 16);
        const value = current + delta;

        if ((current < target && value >= target) || (current > target && value <= target)) {
            return target;
        } else {
            return value;
        }
    },

    lerp(start, current, target, deltaTime) {
        const diff = Math.abs(target - current);

        if (diff < this.precision) {
            return target;
        } else {
            if (current < target) {
                return Math.min(target, lerp(current, target, (this.strength * (deltaTime || 16)) / 16));
            } else {
                return Math.max(target, lerp(current, target, (this.strength * (deltaTime || 16)) / 16));
            }
        }
    },
};

PropertyAnimation.transforms = {
    [TYPE_OBJECT](deltaTime) {
        const start = this.value.start;
        const value = this.value.current;
        const target = this.value.target;
        const keys = this.value.keys;
        const easing = PropertyAnimation.easings[this.easing];
        let completed = true;

        for (let i = 0; i < keys.length; i++) {
            const key = keys[i];

            value[key] = easing.call(this, start[key], value[key], target[key], deltaTime);

            if (value[key] !== target[key]) {
                completed = false;
            }
        }

        this.completed = completed;
    },

    [TYPE_ARRAY](deltaTime) {
        const start = this.value.start;
        const value = this.value.current;
        const target = this.value.target;
        const easing = PropertyAnimation.easings[this.easing];
        let completed = true;

        for (let i = 0; i < value.length; i++) {
            value[i] = easing.call(this, start[i], value[i], target[i], deltaTime);

            if (value[i] !== target[i]) {
                completed = false;
            }
        }

        this.completed = completed;
    },

    [TYPE_NUMBER](deltaTime) {
        const start = this.value.start;
        const value = this.value.current;
        const target = this.value.target;
        const easing = PropertyAnimation.easings[this.easing];

        this.value.current = easing.call(this, start, value, target, deltaTime);

        if (this.value.current === this.value.target) {
            this.completed = true;
        }
    },

    // eslint-disable-next-line
    [TYPE_COLOR](deltaTime) {
        this.completed = true;
    },
};
