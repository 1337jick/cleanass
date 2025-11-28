import importedDurations from 'components/animations/durations';
import importedEasings from 'components/animations/easings';

import fadeIn from 'components/animations/animation-fade-in';
import fadeOut from 'components/animations/animation-fade-out';
import imageClipIn from 'components/animations/animation-image-clip-in';
import title from 'components/animations/animation-title';
import text from 'components/animations/animation-text';
import none from 'components/animations/animation-none';

export const durations = importedDurations;
export const easings = importedEasings;
export const animations = {
    fadeIn,
    fadeOut,
    imageClipIn,
    title,
    text,
    none,
};

export default {
    durations,
    easings,
    animations,
};
