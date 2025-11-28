import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

/**
 * When textarea is resized trigger "appear" event
 *
 * @example
 *     <div class="form-control form-control--textarea form-control--float" data-plugin="inputTextareaEvent">
 *         ...
 *     </div>
 */

$.fn.inputTextareaEvent = createPlugin(function ($element) {
    const $input = $element.find('textarea');
    let height = $input.height();

    $input.on('mouseup mousemove', () => {
        const newHeight = $input.height();

        if (height !== newHeight) {
            height = newHeight;
            $input.trigger('appear');
        }
    });
});
