/**
 * Animation easings for 'motion' library
 */

const easings = {
    easeOut: [0.25, 0.74, 0.22, 0.99],
    easeIn: [0.47, 0.04, 0.5, -0.06],
    easeInOut: [0.55, 0, 0.1, 1],

    // Subtle
    easeInOutSubtle: [0.25, 0.1, 0.25, 1],

    // Easing getter
    get(name) {
        if (typeof name === 'string') {
            if (name in easings) {
                return easings[name];
            } else {
                console.error(`Easing "${name}" not found`);
                return easings.easeInOut;
            }
        } else {
            return name;
        }
    },
};

export default easings;
