import { ENABLED, SEO_ENABLED } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check if H1 exists, if heading order is correct, if buttons have text or aria-label, etc.
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && SEO_ENABLED) {
    /*
     * Check if text elements which may need it have leading-trim classname
     */
    $('.modal').each((_, modal) => {
        const $modal = $(modal);
        const $headings = $modal.find('h1, h2, h3, h4, h5');

        if ($headings.length) {
            const id = $modal.attr('id');
            const label = $modal.attr('aria-label');

            createGroup('seo', 'SEO - Errors', '', 'error');
            console.error(`Modal ${id ? `#${id}` : ''} ${label ? `"${label}"` : ''} has heading elements\n`, 'For example instead of H2 element use `<p role="heading" aria-level="2">`', 'modal: ', $modal.get(0), 'headings:', $headings.toArray());
        }
    });

    /*
     * Check if buttons without text has aria-label or valid aria-labelledby
     */
    $('a, .btn').each((_, button) => {
        const $button = $(button);
        const isButton = $button.attr('href') || $button.attr('role') === 'button' || $button.attr('role') === 'tab';
        const isHidden = !!$button.closest('[aria-hidden="true"]').length;

        if (isButton && !isHidden) {
            const text = button.textContent.trim();
            const label = $button.attr('aria-label');
            const title = $button.attr('title');

            if (!text.length && !label && !title) {
                const labelBy = $button.attr('aria-labelledby');
                const labelTarget = document.getElementById(labelBy);
                const labelText = labelTarget ? labelTarget.textContent.trim() : '';

                if (!labelText.length) {
                    createGroup('seo', 'SEO - Errors', '', 'error');
                    console.error('Button doesn\'t have any text, "title" or "aria-label" or "aria-labelledby" attributes\n', button);
                }
            }
        }

        if ($button.is('a') && !isButton) {
            createGroup('seo', 'SEO - Errors', '', 'error');
            console.error('<a> element doesn\'t have `href` or `role="button"` attribute\n', button);
        }
    });

    /*
     * Check if H1 exists
     */
    const $h1 = $('h1');

    if (!$h1.length) {
        createGroup('seo', 'SEO - Errors', '', 'error');
        console.error('Page is missing H1 heading');
    } else if ($h1.length > 1) {
        createGroup('seo', 'SEO - Errors', '', 'error');
        console.error('Page has multiple H1 headings\n', $h1.toArray());
    }

    /*
     * Check if heading order is correct H1 -> H2 -> H3
     */
    let lastHeadingLavel = 1;
    let lastHeadingElement = null;

    $('h1, h2, h3, h4, h5').each((_, heading) => {
        const level = parseInt(heading.localName.substring(1));

        if (level - lastHeadingLavel > 1) {
            // eg. H3 after H1
            createGroup('seo', 'SEO - Errors', '', 'error');
            console.error(`Heading H${level} is following H${lastHeadingLavel}, missing H${level - 1} element`, `\nH${level}:`, heading, `\nH${lastHeadingLavel}:`, lastHeadingElement);
        }

        lastHeadingLavel = level;
        lastHeadingElement = heading;
    });

    closeGroup('seo');
}
