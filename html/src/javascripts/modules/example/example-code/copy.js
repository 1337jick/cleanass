import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import copyText from 'modules/example/example-generated-image-list/copy-text';

/**
 * Show example code and hide link
 */
$.fn.exampleCodeCopy = createPlugin(function ($link, options) {
    const $text = $link.find('.js-example-code-copy-label');
    const textOriginal = $text.text();

    $link.on('click returnkey', () => {
        copyText(options.code);

        $text.text('Copied');

        setTimeout(() => {
            $text.text(textOriginal);
        }, 2000);
    });
});
