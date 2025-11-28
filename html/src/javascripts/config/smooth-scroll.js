/* global process */

// Enable smooth scrolling
// Defined in .env file as FRONTEND_FEATURE_USE_SMOOTH_SCROLL
export const ENABLED = process.env.useSmoothScroll;

// Lerp, smoothness of scroll
export const SCROLL_LERP = 0.1;

// Gravity well options
// Minimal "lerp" multiplier (1 - gravity well has not effect on lerp)
export const GRAVITY_WELL_LERP_MIN = 0.35;

// Multiplier of scroll wheel effect while inside the gravity well,
// this is used to reduce effect of mouse wheel
export const GRAVITY_WELL_DELTA_MULTIPLIER = 0.25;

// Distance from the well (1 - viewport height) when slowing down should start
export const GRAVITY_WELL_VH_DISTANCE = 0.3;

// Debug snap points
export const SCROLL_SNAP_DEBUG = false;

// Show overlay and instantly move to the target when scroll distance exceeds 200svh
export const USE_SCROLL_OVERLAY = true;
