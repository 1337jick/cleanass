export default function scaleValue(value, aFrom, aTo, bFrom, bTo, clamp = true) {
    const bMin = bFrom < bTo ? bFrom : bTo;
    const bMax = bFrom < bTo ? bTo : bFrom;
    const interpolated = ((value - aFrom) / (aTo - aFrom)) * (bTo - bFrom) + bFrom;

    if (clamp) {
        return Math.max(bMin, Math.min(bMax, interpolated));
    } else {
        return interpolated;
    }
}
