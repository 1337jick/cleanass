import detect from 'util/detect';
import responsive from 'util/responsive';
import { ENABLED } from 'config/ajax-page-loader';

/*
 * Due to limited memory on mobile phones it's preferred to use Ajax page loading only on tablet and desktop.
 * If user prefers reduced motion, disable ajax loading too
 * In Bitrix admin mode we disable it too to prevent conflicts
 */
export default ENABLED && responsive.matches('md-up') && !detect.isReducedMotion() && !detect.isBitrix();
