import $ from 'common/jquery';
import 'util/animation/jquery.transition';
// import 'util/jquery/split-text';

/**
 * Split text into lines and words and show each line / word with a small delay
 *
 * Requires javascripts/util/jquery/split-text.js
 * Requires stylesheets/components/animations/title.scss
 */

// $.transition.sequences['title'] = $.transition.generateSequenceIn('title', {
//     // Split text into lines and words
//     'before': $el => {
//         $el.splitChars();
//     },
// });

// $.transition.sequences['text'] = $.transition.generateSequenceIn('text', {
//     // Split text into lines and words
//     'before': $el => {
//         $el.splitLines();
//     },
// });

/**
 * SVG path line animation sequence
 */

// $.transition.sequences['line'] = $.transition.generateSequenceIn('line', {
//     before: ($path) => {
//         const path = $path.get(0);
//
//         // Stroke animatino with pathLength and vectorEffect doesn't work together
//         if (path.hasAttribute('vector-effect')) {
//             const scale = path.getBoundingClientRect().width / path.getBBox().width;
//             const length = path.getTotalLength() * scale;
//
//             path.removeAttribute('pathLength');
//             path.style.setProperty('--line-length', `${ length }px`);
//         }
//     }
// });

/**
 * Transition sequences to control animation speeds
 *
 * @example
 *     $('.my-element).transition('fade-in fast');
 *     $('.my-element).transition('fade-in slow');
 *     $('.my-element).transition('fade-in block');
 */

$.transition.sequences['fast'] = {
    before: ($el) => $el.addClass('animation--fast'),
    after: ($el) => $el.removeClass('animation--fast'),
};

$.transition.sequences['slow'] = {
    before: ($el) => $el.addClass('animation--slow'),
    after: ($el) => $el.removeClass('animation--slow'),
};

$.transition.sequences['block'] = {
    before: ($el) => $el.addClass('animation--block'),
    after: ($el) => $el.removeClass('animation--block'),
};
