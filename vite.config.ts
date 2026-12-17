import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// served from https://<user>.github.io/workout-app/
export default defineConfig({ base: '/workout-app/', plugins: [react()] });
