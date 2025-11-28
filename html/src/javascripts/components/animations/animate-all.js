export default function animateAll(animations) {
    const controls = animations[0];

    for (let i = 1; i < animations.length; i++) {
        controls.animations = controls.animations.concat(animations[i].animations);
    }

    return controls;
}
