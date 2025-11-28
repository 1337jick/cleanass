import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import debounce from 'lodash/debounce';

import 'util/jquery/serializeobject';
import { matchValues } from 'components/plan/util/filter';

/**
 * Example plan page filter playground component
 * Visualizes how filters and item values match
 */
class ExamplePlanFiltersPlayground {
    static get Defaults() {
        return {
            items: [],
        };
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.$values = $container.find('.js-filters-playground-values');
        this.$result = $container.find('.js-filters-playground-result');
        this.items = this.createItems(this.options.items);

        $container.on('input change', debounce(this.update.bind(this), 250));
        $container.on('change', 'input[type="checkbox"], input[type="radio"]', debounce(this.update.bind(this), 16));

        this.update();
    }

    createItems(items) {
        return items.map((item) => {
            const $output = $('<pre class="example-playground-item"><span>{</span></pre>');
            const props = Object.keys(item).map((prop, index, arr) => {
                const $propOutput = $('<span />')
                    .html(`"${prop}": ${JSON.stringify(item[prop])}`)
                    .appendTo($output);

                if (index !== arr.length - 1) {
                    $('<span>, </span>').appendTo($output);
                }

                return {
                    name: prop,
                    $output: $propOutput,
                };
            });

            // $output.html(JSON.stringify(item));
            $output.append('<span>}</span>');
            this.$result.append($output);

            return {
                data: item,
                props,
                $output,
                state: false,
            };
        });
    }

    update() {
        const values = this.$container.serializeObject();

        this.items.forEach((item) => {
            const matches = !item.data || matchValues(values, item.data);

            item.props.forEach(prop => {
                if (prop.name in values && values[prop.name] !== '') {
                    const matches = matchValues({ [prop.name ]: values[prop.name] }, item.data);

                    if (matches) {
                        prop.$output.addClass('example-playground-item__matching');
                        prop.$output.removeClass('example-playground-item__not-matching');
                    } else {
                        prop.$output.addClass('example-playground-item__not-matching');
                        prop.$output.removeClass('example-playground-item__matching');
                    }
                } else {
                    prop.$output.removeClass('example-playground-item__matching');
                    prop.$output.removeClass('example-playground-item__not-matching');
                }
            });

            item.$output.toggleClass('example-playground-item--not-matching', !matches);
        });

        this.$values.html(JSON.stringify(values, null, '    '));
    }
}

$.fn.examplePlanFiltersPlayground = createPlugin(ExamplePlanFiltersPlayground);
