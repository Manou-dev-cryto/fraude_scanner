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

## Deploy to Vercel

- Connect this repository to one Vercel project and select the **Express** framework preset.
- Use `npm ci` as the install command and `npm run lint && npm run build` as the build command.
- Vite writes the production frontend to `public/`; Vercel serves those files as static assets while the default-exported Express app handles the API routes.
- Keep `GEMINI_API_KEY` as a server-side Vercel environment variable. Never add it to a `VITE_` variable or commit it.
- Course files and SMS screenshots are limited to 3 MiB in production to stay below Vercel's request-size limit after Base64 encoding. Local course uploads remain limited to 15 MiB. Larger production files need a separately configured object-storage upload flow.
