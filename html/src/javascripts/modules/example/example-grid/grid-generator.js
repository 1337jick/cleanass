import $ from 'common/jquery';
import createPlugin from 'jquery-plugin-generator';
import each from 'lodash/each';
import map from 'lodash/map';
import filter from 'lodash/filter';
import exampleCode from 'modules/example/example-grid/example-code';

import 'util/jquery/serializeobject';
import 'util/template/jquery.template';

const COL_SELECTOR_REGEX = /.col--([a-z]+)-([\d]+)$/;
const COL_UNIT_REGEX = /width:\s*[\d.]+(%|vw|vh|vmin|vmax|em|px|rem)/;

function getAllSelectors(parent) {
    let selectors = [];
    let rules = null;

    try {
        rules = parent.rules || parent.cssRules;
    } catch (err) {
        // CSS files which are not from same origin will fail
    }

    each(rules || {}, (rule) => {
        if (rule.type === CSSRule.MEDIA_RULE) {
            selectors = selectors.concat(getAllSelectors(rule));
        } else if ('selectorText' in rule) {
            selectors = selectors.concat(
                map(rule.selectorText.split(','), (selector) => {
                    return {
                        selector: selector.trim(),
                        cssText: rule.cssText,
                    };
                }),
            );
        }
    });

    return selectors;
}

/**
 * Generates grid based on detected CSS classnames
 */
class GridGenerator {
    static get Defaults() {
        return {};
    }

    constructor($container, opts) {
        this.options = $.extend({}, this.constructor.Defaults, opts);
        this.$container = $container;
        this.generate();
    }

    getColumnCount() {
        const columns = {};

        each(document.styleSheets, (stylesheet) => {
            each(getAllSelectors(stylesheet), (selector) => {
                const match = selector.selector.match(COL_SELECTOR_REGEX);

                if (match) {
                    columns[match[1]] = columns[match[1]] || { count: 0, unit: '' };
                    columns[match[1]].count = Math.max(columns[match[1]].count, parseInt(match[2]));
                    columns[match[1]].unit = columns[match[1]].unit || (selector.cssText.match(COL_UNIT_REGEX) || [])[1];
                }
            });
        });

        return columns;
    }

    generate() {
        const columns = this.getColumnCount();
        const breakpoints = Object.keys(columns);
        let html = '';

        // Summary
        html += `<section class="container container-h my-1 text">
            <table><tr><th>Breakpoint</th><th>Column count</th><th>Column unit</th></tr>

            ${map(columns, (column, breakpoint) => {
                return `<tr>
                    <td>${breakpoint}</td>
                    <td>${column.count}</td>
                    <td>${column.unit}</td>
                </tr>`;
            }).join('')}
            </table>
            <p class="my-1">
                Resize browser to see different grid examples for other breakpoints
            </p>`;

        if (breakpoints.includes('xs') && breakpoints.includes('md')) {
            html += exampleCode(
                '<div class="row row--pad">\n' + `   <div class="col col--xs-${columns.xs.count} col--md-${Math.floor(columns.md.count / 2)}"></div>\n` + `   <div class="col col--xs-${columns.xs.count} col--md-${Math.ceil(columns.md.count / 2)}"></div>\n` + '</div>',
            );
        }

        html += '</section>';

        // Columns
        html += map(columns, (column, breakpoint) => {
            const visibilityClassName =
                map(
                    filter(breakpoints, (b) => b !== breakpoint),
                    (b) => `is-hidden--${b}-down`,
                ).join(' ') + ` is-visible--${breakpoint}`;
            let html = '';
            let htmlExample = '';

            // Summary
            // prettier-ignore
            html += `
                <section class="container container-h my-1 ${visibilityClassName}">
                    <h2 class="h3 my-1">With padding, current breakpoint: ${breakpoint.toUpperCase()}</h2>
                    <p>
                        Column count for ${breakpoint} breakpoint: <b>${column.count}</b><br>
                        Column units for ${breakpoint} breakpoint: <b>${column.unit}</b><br>
                        Using <code>container-h</code> in the example: ${column.unit === '%' ? '<b>Yes</b>' : '<b>No</b>, unable to detect if it wouldn\'t break this example'}
                    </p>
                </section>
            `;

            // Only for % based grids use horizontal container
            if (column.unit === '%') {
                html += `<section class="container container-h my-1 ${visibilityClassName}">`;
            } else {
                html += `<section class="container my-1 ${visibilityClassName}">`;
            }

            // With padding, show grid
            html += '<div class="grid-highlight"><div class="grid-highlight__row row row--pad">';

            for (let i = 0; i < column.count; i++) {
                html += `<div class="col col--${breakpoint}-1 grid-highlight__col"></div>`;
            }

            html += '</div>';

            // With padding
            for (let i = 0; i < column.count; i++) {
                html += '<div class="row row--pad grid-example__row">';

                if (i > 0) {
                    html += `<div class="col col--${breakpoint}-${i}"><div class="grid-example__col"><code>col col--${breakpoint}-${i}</code></div></div>`;
                }

                html += `<div class="col col--${breakpoint}-${column.count - i}"><div class="grid-example__col"><code>col col--${breakpoint}-${column.count - i}</code></div></div>`;
                html += '</div>';

                // Example code
                if (i == Math.floor(column.count / 2)) {
                    htmlExample += '<div class="row row--pad">\n';
                    htmlExample += `    <div class="col col--${breakpoint}-${i}"></div>\n`;
                    htmlExample += `    <div class="col col--${breakpoint}-${column.count - i}"></div>\n`;
                    htmlExample += '</div>\n';
                }
            }

            html += '</div>'; // end of grid-highlight

            html += '<div class="example-code"><pre class="example-code__block';
            html += exampleCode(htmlExample);
            htmlExample = '';

            // Without padding
            html += `<h3 class="my-1">Without padding, current breakpoint: ${breakpoint.toUpperCase()}</h3>`;

            // Without padding, show grid
            html += '<div class="grid-highlight"><div class="grid-highlight__row row">';

            for (let i = 0; i < column.count; i++) {
                html += `<div class="col col--${breakpoint}-1 grid-highlight__col"></div>`;
            }

            html += '</div>';

            for (let i = 0; i < column.count; i++) {
                html += '<div class="row grid-example__row">';

                if (i > 0) {
                    html += `<div class="col col--${breakpoint}-${i}"><div class="grid-example__col"><code>col col--${breakpoint}-${i}</code></div></div>`;
                }

                html += `<div class="col col--${breakpoint}-${column.count - i}"><div class="grid-example__col"><code>col col--${breakpoint}-${column.count - i}</code></div></div>`;
                html += '</div>\n';

                // Example code
                if (i == Math.floor(column.count / 2)) {
                    htmlExample += '<div class="row">\n';
                    htmlExample += `    <div class="col col--${breakpoint}-${i}"></div>\n`;
                    htmlExample += `    <div class="col col--${breakpoint}-${column.count - i}"></div>\n`;
                    htmlExample += '</div>\n';
                }
            }

            html += '</div>'; // end of grid-highlight

            html += exampleCode(htmlExample);
            html += '</section>';
            return html;
        }).join('');

        this.$container.html(html).trigger('appear');
    }
}

$.fn.gridGenerator = createPlugin(GridGenerator);
