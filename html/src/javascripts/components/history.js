import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import InView from 'util/jquery/inview';

$.fn.history = createPlugin(($container) => {
    const url = '/' + $container.attr('id');

    new InView($container, {
        distance: innerHeight / -2,
        enter: () => {
            history.pushState({}, '', url);
        },
    });
});
