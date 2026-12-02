# Live try-on demo

Virtual try-on for clothing brands, running fully in the browser. Turn on your camera (or upload a photo), pick a piece, and it follows you as you move.

**Try it:** https://harikantbajaj.github.io/tryon-demo/ (Chrome, Edge or Safari; allow the camera)

## What it shows
- **Live fitting:** a pose model finds your shoulders, elbows, wrists and hips on every frame. The garment is fitted to your torso, and the sleeves follow your arms.
- **Your own products:** upload a flat product shot and the background is removed automatically, so you can try any catalogue piece.
- **Fit controls:** width, length and position sliders.
- **Size hint:** enter your height, step back until your feet are in frame, and it estimates a size from your shoulder width.
- **Privacy:** everything runs on your device. The camera feed is never uploaded.
- **Snapshot:** save the look as an image.

## How it's built
One HTML file with no server and no API keys: MediaPipe Pose (in-browser) plus canvas warping. In a production build for a brand, the same flow uses the brand's own catalogue and a generative try-on model for photo-real results, inside the product page or a WhatsApp chat.

The garments are sample designs drawn for this demo.

Built by **Harikant Bajaj**, AI engineer, Gurugram. harikantb08@gmail.com · +91 91090 20520
