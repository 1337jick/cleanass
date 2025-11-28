export default function arrayRemove(arr, item) {
    let index = -1;

    while ((index = arr.indexOf(item)) !== -1) {
        arr.splice(index, 1);
    }

    return arr;
}
