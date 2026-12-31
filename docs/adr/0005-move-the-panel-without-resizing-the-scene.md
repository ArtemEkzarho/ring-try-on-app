# Move the panel without resizing the scene

Hiding the panel gives its place to the camera. Animating the layout itself would change the size of the 3D canvas in every frame, and each change clears it, so the jewelry would flicker. Instead the layout changes once and at once, and the panel and the video glide from their old places with `translate` and `scale`, which leave the canvas alone.

During a swipe the layout has not changed yet, so `panel/panelDrag.ts` calculates where everything would be and moves it there by hand.

## Consequences

- The canvas measures its size without the scaling (`resize={{ offsetSize: true }}` in `scene/JewelryRenderer.tsx`). Without this option it takes the size from the middle of the movement.
- The movement in `panel/panel.css` and the one in `panel/glide.ts` have the same duration and easing. Change them together.
