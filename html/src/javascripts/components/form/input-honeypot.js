import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import { getRelativeFocusable, getTabbableNodes } from 'focus-lock/dist/es2019';

/**
 * Honeypot field is special field user to detect BOTS
 * We call JS plugin 'inputBear' not 'inputHoneypot' to prevent trigging any automated detection.
 * For users we make this field invisible and keyboard inaccessible by using JS.
 */
$.fn.inputBear = createPlugin(function ($container) {
    const $input = $container.find('input, textarea').addBack('input, textarea');
    const input = $input.get(0);
    let lastFocused = document.body;

    // Save last focused item
    $(document).on('focusin', (event) => {
        if (event.target !== $input.get(0)) {
            lastFocused = event.target;
        }
    });

    // When input is focused check if previous focused element was before or after
    // and change focus to either next or previous element
    $input.on('focus', (event) => {
        const relative = getRelativeFocusable(event.target, document, true);
        if (relative) {
            const focusables = getTabbableNodes([document], new Map());
            const lastIndex = focusables.findIndex(({ node }) => node === lastFocused);
            const inputIndex = focusables.findIndex(({ node }) => node === input);

            if (lastIndex > inputIndex) {
                relative.prev.node.focus();
            } else {
                relative.next.node.focus();
            }
        }
    });
});
