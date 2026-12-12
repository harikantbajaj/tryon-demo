# Live try-on demo

Virtual try-on for clothing brands. Turn on your camera (or upload a photo), pick a piece, and it follows you as you move. Then make it photo-real with generative AI.

**Try it:** https://harikantbajaj.github.io/tryon-demo/ (Chrome, Edge or Safari; allow the camera)

## What it shows

**On your device (no upload):**
- **Live fitting:** a pose model tracks shoulders, elbows, wrists and hips on every frame. The garment fits your torso, the sleeves follow your arms, and you can pick slim, regular or relaxed fit.
- **Realistic layering (AI segmentation):** a segmentation model separates hair, skin and clothes, so hands, forearms and hair appear in front of the garment.
- **Fabric shading:** the folds and shadows of what you're wearing are carried onto the garment.
- **Colour match (AI):** reads your skin tone and undertone and ranks which pieces suit you, with a reason for each.
- **Size hint:** from your shoulder width and height, adjusted for the fit you pick.
- **Your own products:** upload a flat product shot; the background is removed and the shoulders and hem are found automatically.
- **Hands-free:** raise a hand above your head to switch to the next piece.
- **Lookbook:** save up to three looks and download them side by side.

**Photo-real (generative AI, free):** "Make it photo-real" crops a 3:4 portrait around your body, sends it with the garment image to [IDM-VTON](https://huggingface.co/spaces/yisol/IDM-VTON), a free public research try-on model on Hugging Face, and shows a realistic before/after. No account or API key is needed. It runs on a shared free GPU, so it shows your place in the queue and retries automatically if the connection drops. This page stores nothing.

## How it's built
- `index.html`: one static page. MediaPipe Pose and the multiclass selfie segmenter run in the browser (WebAssembly/GPU), with canvas warping and compositing. The photo-real step calls the IDM-VTON Gradio queue API directly from the browser.
- `api/` (optional, not used by the live page): a Cloudflare Worker for a paid, commercial try-on model (FASHN v1.6 on fal.ai) that keeps the provider key on the server, caps use per visitor and per day, and refunds a try when the model fails. It's the production path for a brand, since IDM-VTON's licence is non-commercial.

The garments are sample designs drawn for this demo. For a brand, the same flow runs on its own catalogue, on the product page or in a WhatsApp chat.

Built by **Harikant Bajaj**, AI engineer, Gurugram. harikantb08@gmail.com · +91 91090 20520
