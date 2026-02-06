# Bunny Hop!

A cute kawaii 2D platformer starring a bunny! Built for kids — collect stars, avoid mice, and reach the goal house.

## Quick Start

Serve the files with any static server:

```bash
npx serve .
```

Then open http://localhost:3000 in your browser.

## Controls

- **Desktop**: Arrow keys to move, Space to jump
- **Mobile/Tablet**: On-screen touch buttons (auto-shown on touch devices)

## Optional: Generate AI Sprites

The game works out of the box with built-in fallback sprites. To generate fancier sprites via Google Gemini:

1. Add your API key to `.env`:
   ```
   GEMINI_API_KEY=your-key-here
   ```
2. Install dependencies and generate:
   ```bash
   npm install
   node generate-assets.js
   ```

## PWA / Offline

The game is a Progressive Web App. Once loaded in a browser, it can be installed to your home screen and played offline.
