import 'common/jquery';

export function getThemeClassNames($element) {
    const className = typeof $element === 'string' ? $element : $element.attr('class') || '';
    return className
        .split(' ')
        .filter((className) => className.indexOf('ui-') === 0)
        .join(' ');
}

export function setThemeClassNames($element, classNames) {
    $element.removeClass(getThemeClassNames($element));
    $element.addClass(classNames);
}

export default {
    getThemeClassNames,
    setThemeClassNames,
};
