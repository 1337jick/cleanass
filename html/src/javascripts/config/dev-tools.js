/* global process */
// DevTools enabled ONLY in development mode, set to false to disable all tools
export const ENABLED = process.env.NODE_ENV === 'development';

/*
 * Check that image in the intro it not lazy loaded
 * ----------------------------------------------------------------------------
 */
export const INTRO_IMAGE_ENABLED = true;

/*
 * Check if image source image width and height is larger than rendered image width and height
 * If it's not then image quality will be insufficient
 * ----------------------------------------------------------------------------
 */
export const IMAGE_SIZES_ENABLED = false;

// Show overlay over each image with its natural and original size
export const IMAGE_SIZES_OVERLAY_ENABLED = false;

/*
 * Check layout shift after initializing JS plugins
 * ----------------------------------------------------------------------------
 */
export const LAYOUT_SHIFT_ENABLED = true;

// Variable to enable deep-check, this is very expensive!!!
// Enable ONLY while testing layout shift locally, DO NOT commit!!!
export const LAYOUT_SHIFT_DEEP_CHECK_ENABLED = false;

// Allow position/height change of N amount of pixels
export const LAYOUT_SHIFT_TOLLERANCE = 5;

// CSS selector for sections
export const LAYOUT_SECTION_SELECTOR = '[data-scroll-section]';

// CSS selector for elements which may change size
export const LAYOUT_ELEMENT_SELECTOR = '[data-plugin], .content-animation';

/*
 * Outputs LCP metrics
 * ----------------------------------------------------------------------------
 */
export const LCP_ENABLED = false;

/*
 * Check if text elements which may need it have leading-trim classname
 * ----------------------------------------------------------------------------
 */
export const LEADING_TRIM_ENABLED = true;

// CSS selector for elements which to ignore
export const LEADING_TRIM_IGNORE_SELECTOR = '.leading-trim, .text, .sr-only, .is-visually-hidden, #__bs_notify__, .browser-message, .btn, code, pre, picture, script, select, option, textarea, noscript, style, .form-control--float label, label.error';

/*
 * Check if H1 exists, if heading order is correct, if buttons have text or aria-label, etc.
 * ----------------------------------------------------------------------------
 */
export const SEO_ENABLED = true;

/*
 * Check if text is inside semantic tags
 * ----------------------------------------------------------------------------
 */
export const SEO_TEXT_TAGS_ENABLED = true;

// CSS selector for elements which to ignore
export const SEO_TEXT_TAGS_IGNORE_SELECTOR =
    'img, picture, source, video, iframe, svg, script, noscript, style, link, br, ' +
    'label, input, textarea, select, hr, ' +
    'button, a, [role="button"], .btn, ' +
    'p, blockquote, h1, h2, h3, h4, h5, p, ol, ul, table, dl, dd, dt, ' +
    '[aria-hidden="true"]:not(.accordion__content):not(.tabs-contents__content):not([data-content-animation-item]), ' +
    '.sr-only, #__bs_notify__, ' +
    'code, pre';

/*
 * Check if SVG elements have `backface-visibility: hidden` or `will-change: transform`
 * which improves perofrmance in Chrome
 * ----------------------------------------------------------------------------
 */
export const SVG_ENABLED = true;
export const SVG_MIN_WIDTH = 300;
export const SVG_MIN_HEIGHT = 300;
export const SVG_IGNORE_SELECTOR = '.btn__outline';

/*
 * Find applied classnames and check if they are defined in CSS
 * ----------------------------------------------------------------------------
 */
export const UNDEFINED_CLASSNAMES_ENABLED = true;

// List of classnames which we should ignore
// We are ignoring a list of classnames because defintions by default are empty and removed by minifier
export const UNDEFINED_CLASSNAMES_IGNORE = [
    // Feature detection classnames added by JS
    'js',
    'no-js',
    'has-hover',
    'no-hover',

    // Smooth scroll classname added by 3rd part JS library
    'no-scroll-smooth',

    // In starter footer doesn't have any specific styles
    'breadcrumbs__item__divider',
    'accordion__heading',
    'footer',

    'modal__animation', // Element user for animations, may not be used, but it's part of the macro, so we can't remove it
    'btn--clone', // This is for JS, it's replaced with btn--cloned

    /^js-/, // .js classnames are references by javascript
    'clear-fix', // used in symfony dev tools
];

// List of CSS selector, if element matches then it's ignored
export const UNDEFINED_CLASSNAMES_ELEMENTS_IGNORE = [
    '.browser-message *', // browser message
    '.sf-toolbar, .sf-toolbar *', // symfony dev tools
];

// Ignore classname which is BEM block and has BEM elements in them, but block
// classname itself doesn't have any styles
export const UNDEFINED_CLASSNAMES_IGNORE_MODIFIER_PARENT = true;

/*
 * Check if all `id` attributes are unique
 * ----------------------------------------------------------------------------
 */
export const UNIQUE_ID_ENABLED = true;

/*
 * Check if smooth scroll sticky ID is not data-scroll-section
 * ----------------------------------------------------------------------------
 */
export const SMOOTH_SCROLL_ENABLED = true;
