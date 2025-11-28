/**
 * Animation easing functions which take only 1 argument
 * time with value from 0 to 1
 */
import bezier from './easings-bezier';

export const easeCarousel = bezier(0.6, 0, 0.1, 1);
export const easeFreeCarousel = (t) => 1 + --t * t * t * t * t;
