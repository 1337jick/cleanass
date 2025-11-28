import $ from 'common/jquery';

import each from 'lodash/each';
import createPlugin from 'jquery-plugin-generator';
import Splitting from 'splitting';

import { ENABLED } from 'config/dev-tools';

const SHY_CHAR = '\u00AD';

/**
 * Split text lines, add a wrapper element around each line
 */
$.fn.splitChars = createPlugin(
    function ($container) {
        // Debug
        if (ENABLED && $container.parent().closest('.splitting').length) {
            console.error('$.fn.splitChars was called on element which has splitting already applied to the ancestor element\n\tElement:', $container.get(0), '\n\tAncestor element:', $container.parent().closest('.splitting').get(0));
        } else if (ENABLED && $container.find('.splitting').length) {
            console.error('$.fn.splitChars was called on element which has splitting already applied to the child element\n\tElement:', $container.get(0), '\n\tChild element:', $container.find('.splitting').get(0));
        }

        // If we have a splitting classname, then wrapping is hardcoded
        // otherwise use Splitting library
        if (!$container.hasClass('splitting')) {
            const initialHTML = $container.addClass('splitting').html();
            const initialHeight = $container.height();
            const $prevElementsWithPlugins = $container.find('[data-plugin]');

            $container.addClass('is-splitting');

            const splitting = Splitting({
                target: fixWhiteSpaces($container).get(0),
                by: 'chars',
                force: true,
            });

            // Restore elements with plugins, otherwise plugins will be broken
            const $nextElementsWithPlugins = $container.find('[data-plugin]');
            $prevElementsWithPlugins.each((index, element) => {
                $nextElementsWithPlugins.eq(index).replaceWith(element);
            });

            $container.removeClass('is-splitting');

            // Add data-char to each of the characters, it's used by JS animation
            // for "stagger" effect
            each(splitting, (splitting) => {
                splitting.chars.forEach((char, index) => {
                    $(char).data('char-index', index);
                });
            });

            fixWhiteSpaceEmptySpaces($container);

            // If element height changed, then trigger "appear" event which forces
            // smooth scroll to update
            const rafHandle = requestAnimationFrame(() => {
                if ($container.height() !== initialHeight) {
                    $container.trigger('appear');
                }
            });

            // Destroy API function
            this.destroy = function () {
                $container.removeData('split-lines').html(initialHTML).removeClass('splitting words lines chars');
                cancelAnimationFrame(rafHandle);
            };
        } else {
            // Hardcoded word, don't destroy
            this.destroy = function () {};
        }
    },
    {
        namespace: 'split-lines',
    },
);

$.fn.splitLines = createPlugin(
    function ($container) {
        // Debug
        if (ENABLED && $container.parent().closest('.splitting').length) {
            console.error('$.fn.splitLines was called on element which has splitting already applied to the ancestor element\n\tElement:', $container.get(0), '\n\tAncestor element:', $container.parent().closest('.splitting').get(0));
        } else if (ENABLED && $container.find('.splitting').length) {
            console.error('$.fn.splitLines was called on element which has splitting already applied to the child element\n\tElement:', $container.get(0), '\n\tChild element:', $container.find('.splitting').get(0));
        }

        // If we have a splitting classname, then wrapping is hardcoded
        // otherwise use Splitting library
        if (!$container.hasClass('splitting')) {
            const initialHTML = $container.addClass('splitting').html();
            const initialHeight = $container.height();
            const $prevElementsWithPlugins = $container.find('[data-plugin]');

            $container.addClass('is-splitting');

            const splitting = Splitting({
                target: fixWhiteSpaces($container).get(0),
                by: 'lines',
                force: true,
            });

            $container.removeClass('is-splitting');

            // Restore elements with plugins, otherwise plugins will be broken
            const $nextElementsWithPlugins = $container.find('[data-plugin]');
            $prevElementsWithPlugins.each((index, element) => {
                $nextElementsWithPlugins.eq(index).replaceWith(element);
            });

            // Wrap each word for advanced animations
            each(splitting, (splitting) => {
                // Add class if &shy; is found
                splitting.words.forEach((word) => {
                    if (word.textContent.includes(SHY_CHAR)) {
                        $(word).addClass('word--shy');
                    }
                });

                $(splitting.words).wrapInner('<span class="word-wrap"></span>');
                splitting.lines.forEach((line, index) => {
                    $(line).data('line-index', index);
                });
            });

            fixWhiteSpaceEmptySpaces($container);
            textNobrFix($container);

            // If element height changed, then trigger "appear" event which forces
            // smooth scroll to update
            const rafHandle = requestAnimationFrame(() => {
                if ($container.height() !== initialHeight) {
                    $container.trigger('appear');
                }
            });

            // Destroy API function
            this.destroy = function () {
                $container.removeData('split-lines').html(initialHTML).removeClass('splitting words lines chars');
                cancelAnimationFrame(rafHandle);
            };
        } else {
            // Hardcoded word, don't destroy
            this.destroy = function () {};
        }
    },
    {
        namespace: 'split-lines',
    },
);

/**
 * Fix whitespaces &nbsp; from being removed
 *
 * @param {jQuery} $element Element which content to replace
 * @returns {jQuery} Same element
 */
function fixWhiteSpaces($element) {
    let content = $element.get(0).innerHTML;

    if (content.includes('&nbsp;') || content.includes('\u00a0') || content.includes('\u202F')) {
        // eslint-disable-line no-irregular-whitespace
        // Preserve non breaking space, either as HTML entity encoded or as unicode string
        content = content.replace(/[^\s\t\r\n><]+((&nbsp;|\u00a0|\u202F)[^\s\t\r\n><]+)+/g, (text) => {
            text = text.replace(/\u202F/g, '<span class="whitespace whitespace--thin"></span>');
            return `<span class="text-nowrap">${text}</span>`;
        });

        // Replace empty space between <span> elements with whitespace element
        content = content.replace(/(<[^>]+>) </g, '<span class="whitespace"></span>$1<');

        $element.get(0).innerHTML = content;

        // Between two text-nowrap elements, there should be a word-nowrap-spacer element
        // to prevent lines not wrapping in Firefox
        $element.find('.text-nowrap + .text-nowrap').each((_index, element) => {
            if (element.previousSibling.nodeType === Node.ELEMENT_NODE) {
                const span = document.createElement('span');
                span.className = 'word-nowrap-spacer';
                element.parentNode.insertBefore(span, element);
            }
        });
    }

    return $element;
}

/**
 * Move whitespace elements into previous .word
 * This is needed to prevent line starting with a .whitespace element
 *
 * If text alignment is right, move .whitespace into next .word element
 * to prevent line ending with a .whitespace element
 *
 * @param {jQuery} $element Element which content to replace
 * @returns {jQuery} Same element
 */
function fixWhiteSpaceEmptySpaces($element) {
    const cssAlign = $element.css('text-align');

    if (cssAlign !== 'right' && cssAlign !== 'end') {
        $element.find('.whitespace').each((_index, whitespace) => {
            if ($(whitespace).is('.word + .whitespace')) {
                const $whitespace = $(whitespace);
                $whitespace.appendTo($whitespace.prev());
            }
        });
    } else {
        $element.find('.word').each((_index, word) => {
            if ($(word).is('.whitespace + .word')) {
                const $word = $(word);
                $word.prev().prependTo($word);
            }
        });
    }
}

/**
 * Replace dash symbols with <span>-</span>
 * This allows dash to wrap.
 *
 * @param {JQuery} $element Element which content to replace
 * @returns {JQuery} Same element
 */
// function textDashWrap($element) {
//     const $elements = $element.add($element.find('*'));

//     for (let i = $elements.length - 1; i >= 0; i--) {
//         const nodes = $elements[i].childNodes;

//         for (let k = 0; k < nodes.length; k++) {
//             const node = nodes[k];
//             if (node.nodeType === Node.TEXT_NODE && node.textContent.indexOf('-') !== -1) {
//                 $(node).replaceWith(node.textContent.split('-').join('<span>-</span>'));
//             }
//         }
//     }

//     return $element;
// }

/**
 * Move space outside the <nobr> element, otherwise
 * line breaks don't work.
 *
 * @param {JQuery} $element Element which content to replace
 * @returns {JQuery} Same element
 */
function textNobrFix($element) {
    const $nobr = $element.find('nobr');

    for (let i = 0; i < $nobr.length; i++) {
        const nodes = $nobr.get(i).childNodes;
        const last = nodes[nodes.length - 1];

        if (last && last.textContent && last.textContent.substr(-1) === ' ') {
            const node = document.createTextNode(' ');
            node.after($nobr.get(i));

            // Remove space
            last.textContent = last.textContent.substr(0, last.textContent.length - 1);
        }
    }

    return $element;
}
