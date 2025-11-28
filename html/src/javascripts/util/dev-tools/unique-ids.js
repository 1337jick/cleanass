import $ from 'common/jquery';
import { ENABLED, UNIQUE_ID_ENABLED } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check if all `id` attributes are unique
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && UNIQUE_ID_ENABLED) {
    /*
     * Check if all `id` attributes are unique
     */
    let elementMap = {};
    let elementMapNotUnique = {};

    $('[id]').each((_, element) => {
        const id = $(element).attr('id');
        if (id) {
            if (!(id in elementMap)) {
                elementMap[id] = [element];
            } else {
                elementMapNotUnique[id] = [].concat(elementMap[id], element);
            }
        }
    });

    for (let id in elementMapNotUnique) {
        createGroup('unique-ids', 'Unique ID attributes - Warnings', '', 'error');
        console.error(`ID "${id}" is not unique, elements:`, elementMapNotUnique[id]);
    }

    elementMap = null;
    elementMapNotUnique = null;

    closeGroup('unique-ids');
}
