# Estimate the light from the video

With the same light everywhere, jewelry looks pasted on in dim or warm rooms. Browsers tell nothing about the light, so we estimate its brightness and tint from a tiny copy of the video frame twice a second, and change the exposure of the scene and the color of the metal.

The color of light and the color of things can't be fully told apart. Skin looks exactly like something grey in warm light, so the hand and the arm are left out, grey things count the most, and only a part of the measured tint is believed. A slightly wrong tint is better than gold that turns green next to a colorful wall.

## Consequences

The reflections stay the same in every room: they come from the lights in `scene/StudioLights.tsx`, not from the surroundings.
