// vite.config.js
import { defineConfig } from 'vite';
import commonjs from 'vite-plugin-commonjs';

export default defineConfig({
  plugins: [
    commonjs({
      include: ['**/grammar.js'],
      // Or transform all CommonJS modules
      dynamic: {
        // These modules will be transformed
        nested: true
      }
    })
  ]
});