# HoopForm
1. Get a free API key from Google AI Studio (aistudio.google.com).
2. Push this folder to a GitHub repo and import it in Vercel (no build settings needed).
3. In Vercel > Settings > Environment Variables add GEMINI_API_KEY and APP_CODE (any passcode you choose), then redeploy.
   Optional: GEMINI_MODEL (default gemini-3.8-flash; use one your AI Studio account lists).
4. Open the https link. Android Chrome: menu > Add to Home screen. iPhone Safari: Share > Add to Home Screen.
Local testing: `npx vercel dev`.
