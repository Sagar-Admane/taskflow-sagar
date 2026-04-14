# Greening Assessment Frontend

This frontend is built with Vite + React + TypeScript. It connects to the backend at `http://localhost:3000` using the Vite dev server proxy.

## Run locally

1. Open a terminal in `frontend`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend:
   ```bash
   npm run dev
   ```

## API proxy

The frontend uses `/api` as its API prefix. The proxy in `vite.config.ts` forwards requests to the backend on port `3000`.

## Notes

- Login and register forms are included.
- Projects can be created and viewed.
- Task status, priority, and due date can be updated.
- The design uses a bright magenta/teal/purple theme with neon accent styling.
