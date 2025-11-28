/**
 * Creates a promise which has "resolve" and "reject" functions
 * just like $.Deferred()
 *
 * @returns {Promise} Promise
 */
export default function PromiseWithResolvers() {
    const callbacks = {};
    const promise = new Promise((resolve, reject) => {
        callbacks.resolve = resolve;
        callbacks.reject = reject;
    });
    promise.resolve = (...args) => {
        callbacks.resolve(...args);
        return promise;
    };
    promise.reject = (...args) => {
        callbacks.reject(...args);
        return promise;
    };
    return promise;
}
