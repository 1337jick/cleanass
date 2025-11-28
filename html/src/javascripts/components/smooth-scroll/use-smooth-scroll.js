import detect from 'util/detect';
import { ENABLED } from 'config/smooth-scroll';

/*
 * We disable custom scroller on touch devices for performance reasons,
 * on touch devices also is a momentum scrolling, so this feature is useless
 * We also disable custom scroller if user has requested for reduced motion
 * Also use same method for mobile and tablet detection as locomotive scroll
 */

function isLocomotiveApplied() {
    const tabletBreakpoint = 768;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || window.innerWidth < tabletBreakpoint;
    const isTablet = isMobile && window.innerWidth >= tabletBreakpoint;

    return !isMobile && !isTablet;
}

export default ENABLED && !detect.isReducedMotion() && !detect.isIOS() && !detect.isAndroid() && isLocomotiveApplied();
