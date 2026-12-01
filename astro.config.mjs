import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://portal-editorial.local',
  // Renderizado bajo demanda para que los endpoints JSON apliquen los filtros en tiempo real.
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // Desactiva la barra de herramientas de desarrollo (incluye el botón "Audit").
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
});
