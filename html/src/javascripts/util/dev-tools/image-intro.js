import $ from 'common/jquery';
import { ENABLED, INTRO_IMAGE_ENABLED } from 'config/dev-tools';
import { createGroup, closeGroup } from 'util/dev-tools/util/group';

/**
 * Check that image in the intro it not lazy loaded
 *
 * This code runs only in development mode and is removed from production build
 */
if (ENABLED && INTRO_IMAGE_ENABLED) {
    const $images = $('img')
        // Find all iages with 'lazy' plugin or lazy attribute
        .filter((_, img) => {
            return $(img).attr('loading') === 'lazy';
        })
        // Find only above-the-fold images
        .filter(function () {
            const rect = this.getBoundingClientRect();
            const isVisible = rect.top < window.innerHeight && rect.top + rect.height > 0 && rect.left < window.innerWidth && rect.left + rect.width > 0;
            return isVisible;
        });

    if ($images.length) {
        createGroup('image-intro', 'Intro images - Errors', '', 'error');
        console.error('Images are above the fold, but has lazy loading, this causes flicker on page load and affects Lighthouse score because of Largest Contentful Paint:\n', $images.toArray());
    }

    closeGroup('image-intro');
}
