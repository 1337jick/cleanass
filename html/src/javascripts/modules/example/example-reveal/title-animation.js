import $ from 'common/jquery';
import 'util/animation/jquery.transition';
import 'util/jquery/split-text';

/*
 * Tihs is a copy of html/src/javascripts/components/jquery.transition-sequences.js for
 * repeat example page
 */
$.transition.sequences['title'] = $.transition.generateSequenceIn('title', {
    // Split text into lines and words
    before: ($el) => {
        $el.splitChars();
    },
});

$.transition.sequences['text'] = $.transition.generateSequenceIn('text', {
    // Split text into lines and words
    before: ($el) => {
        $el.splitLines();
    },
});
