/**
 * Animation which doesn't do anything and completes immediatelly
 *
 * @returns {object} Animation
 */
export default function none() {
    const resolved = Promise.resolve();

    return {
        animations: [],
        then: resolved.then.bind(resolved),
        pause: () => null,
        play: () => null,
        complete: () => null,
        cancel: () => null,
        stop: () => null,
        time: 0,
        startTime: null,
        duration: 0,
        speed: 1,
    };
}
