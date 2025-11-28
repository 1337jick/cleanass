import { signal, Signal, untracked } from './signal.js';

const symbolGetRaw = Symbol();

/**
 * Returns property from target
 *
 * @param {object} target Target object
 * @param {string} key Property
 * @returns {any} Property value
 */
function getProp (target, key) {
    if (key === symbolGetRaw) {
        return (key) => target[key];
    } else {
        return target[key] && target[key].value;
    }
}

/**
 * Set property to target
 * @param {object} target Target object
 * @param {string} key Property
 * @param {any} value Property value
 * @returns
 */
function setProp (target, key, value) {
    if (value instanceof Signal) {
        target[key] = value;
    } else if (key in target) {
        target[key].value = value;
    } else {
        target[key] = signal(value);
    }
    return true;
}

/**
 * Returns an object from the state, which uses
 * signal under the hood while allowing to get/set values without using .value
 *
 * @param {object} state State
 * @returns {object} Proxy object
 * @example
 *     const data = signalObject({ name: 'John', age: 30 });
 *
 *     // Set values
 *     data.name = 'Jane';
 *
 *     // Get values
 *     console.log(`${ data.name } is ${ data.age } years old`); // => 'Jane is 30 years old'
 *
 *     // Output info when data changes
 *     effect(() => {
 *         console.log(`${ data.name } is ${ data.age } years old`);
 *     });
 */
export class SignalObject {
    constructor (states) {
        const signalState = {};

        untracked(() => {
            states.forEach((state) => {
                if (state instanceof SignalObject) {
                    // Copy signals, so that changing old object value also changes
                    // new object value and vice-versa
                    const getRaw = state[symbolGetRaw];
                    for (let key in state) {
                        setProp(signalState, key, getRaw(key));
                    }
                } else {
                    for (let key in state) {
                        setProp(signalState, key, state[key]);
                    }
                }
            });
        });

        return new Proxy(signalState, {
            get: getProp,
            set: setProp,

            // Allow `data instanceof SignalObject`
            getPrototypeOf: () => SignalObject.prototype
        });
    }
}

/**
 * Returns an object from the state, which uses
 * signal under the hood while allowing to get/set values without using .value
 *
 * @param {object} state State
 * @returns {object} Proxy object
 * @example
 *     const data = signalObject({ name: 'John', age: 30 });
 *
 *     // Set values
 *     data.name = 'Jane';
 *
 *     // Get values
 *     console.log(`${ data.name } is ${ data.age } years old`); // => 'Jane is 30 years old'
 *
 *     // Output info when data changes
 *     effect(() => {
 *         console.log(`${ data.name } is ${ data.age } years old`);
 *     });
 */
export function signalObject (...states) {
    return new SignalObject(states);
}
