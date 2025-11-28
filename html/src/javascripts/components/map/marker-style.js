import each from 'lodash/each';
import responsive from 'util/responsive';

const IS_MOBILE = responsive.matches('sm-down');

// These settings can overwritten in the template since we merge
// together window.MARKER_ICONS and this config
const MARKER_ICONS = {
    default: {
        url: '',
        size: [60, 60],
        scaledSize: [60, 60],
        anchor: [30, 30],

        scale: (zoom) => {
            // On mobile phone and on small zoom show smaller icons
            return IS_MOBILE || zoom < 14 ? 0.5 : 1;
        },
    },
};

// Secondary markers, usually they are all same size so we use loop to
// set sizes
each(['metro'], (icon) => {
    MARKER_ICONS[icon] = {
        url: '',
        size: [50, 50],
        scaledSize: [50, 50],
        anchor: [25, 25],

        scale: (zoom) => {
            // On mobile phone and on small zoom show smaller icons
            return IS_MOBILE || zoom < 14 ? 0.6 : 1;
        },
    };
});

export default MARKER_ICONS;
