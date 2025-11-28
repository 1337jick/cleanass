import reduce from 'lodash/reduce';
import each from 'lodash/each';

const POINT_COUNT = 20;
const DURATION = 250;
const DELTA = DURATION / POINT_COUNT;


/**
 * Returns an object clone with 0 as values
 *
 * @param {object|array|number} value Value
 * @returns {object|array|number} Empty value
 */
function empty (value) {
    if (typeof value === 'object' && value) {
        if (Array.isArray(value)) {
            return [].concat(value).fill(0);
        } else {
            return reduce(value, (acc, v, key) => {
                acc[key] = 0;
                return acc;
            }, {});
        }
    } else {
        return 0;
    }
}


/**
 * Calculates value change speed
 */
export default class Speed {
    constructor (value = 0) {
        this.handle = null;
        this.baseValue = value;
        this.value = value;
        this.reset();
    }

    /**
     * Start observing change
     */
    start () {
        if (!this.handle) {
            this.handle = setInterval(this.tick.bind(this), DELTA);
        }
    }

    /**
     * Stop observing change
     */
    stop () {
        if (this.handle) {
            clearInterval(this.handle);
            this.handle = null;
        }
    }

    /**
     * Reset
     */
    reset (baseValue) {
        this.stop();

        if (baseValue === 0 || baseValue && typeof baseValue === 'object') {
            this.baseValue = baseValue;
        }

        this.value = this.baseValue;
        this.points = new Array(20).fill(0).map(() => this.baseValue);
        this.index = 0;
    }

    /**
     * Update point list
     *
     * @protected
     */
    tick () {
        const points = this.points;

        points[this.index] = this.value;
        this.index = (this.index + 1) % POINT_COUNT;
    }

    /**
     * Set value
     *
     * @param {number} value Value
     */
    set (value) {
        this.value = value;
    }

    /**
     * Returns speed per second
     *
     * @returns {number} Speed
     */
    get () {
        const index = this.index;
        const points = this.points;
        let   sum = empty(this.baseValue);
        let   prevValue = this.points[0];

        for (let i = 1; i < POINT_COUNT; i++) {
            const offset = (index + i) % POINT_COUNT;
            const value = points[offset];

            if (typeof value === 'object') {
                each(value, (value, key) => {
                    sum[key] += value - prevValue[key];
                });
            } else {
                sum += value - prevValue;
            }

            prevValue = value;
        }

        // Normalize to 1 second
        if (typeof sum === 'object') {
            each(sum, (value, key) => {
                sum[key] = value * 1000 / DURATION;
            });

            return sum;
        } else {
            return sum / DURATION * 1000;
        }
    }
}
