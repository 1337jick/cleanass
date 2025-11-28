import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';

$.fn.inputPassword = createPlugin(function ($container) {
    const $toggle = $container.find('.js-input-password-toggle');
    const $input = $container.find('input');
    const labelShow = $toggle.data('passwordLabelShow') || $toggle.attr('aria-label');
    const labelHide = $toggle.data('passwordLabelHide');

    $toggle.on('click returnkey', () => {
        const isActive = $input.attr('type') !== 'text';

        $input.attr('type', isActive ? 'text' : 'password');
        $toggle.toggleClass('form-control__password-toggle--active', isActive);

        // Change labels
        if (labelShow && labelHide) {
            $toggle.attr('aria-label', isActive ? labelHide : labelShow);
        }
    });
});
