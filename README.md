<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# fraude_scanner

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/4ef5216b-394d-4ba6-ad8a-d3fa83531a6f

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `GEMINI_API_KEY=your_key_here` in [.env.local](.env.local). The server loads this file before initializing Gemini.
3. Run the app:
   `npm run dev`

For Vercel, add `GEMINI_API_KEY` in the project's Environment Variables settings instead of uploading `.env.local`.
