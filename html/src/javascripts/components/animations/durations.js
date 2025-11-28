/**
 * Animation durations for motion library
 * Durations are in seconds
 */
const durations = {
    fast: 0.2,
    normal: 0.4,
    slow: 0.8,
    block: 1.4,

    // Title animation
    title: 0.7,
    titleStagger: 0.01,

    // Text animation
    text: 0.7,
    textStagger: 0.04,

    // Duration getter
    get(name) {
        if (typeof name === 'string') {
            if (name in durations) {
                return durations[name];
            } else {
                console.error(`Duration "${name}" not found`);
                return durations.normal;
            }
        } else {
            return name;
        }
    },
};

export default durations;
