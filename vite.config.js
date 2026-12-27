import { defineConfig } from 'vite';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    build: {
        rollupOptions: {
            input: {
                main: resolve(__dirname, 'index.html'),
                login: resolve(__dirname, 'login.html'),
                register: resolve(__dirname, 'register.html'),
                dashboard: resolve(__dirname, 'dashboard.html'),
                lands: resolve(__dirname, 'lands.html'),
                plants: resolve(__dirname, 'plants.html'),
                investments: resolve(__dirname, 'investments.html'),
                investor: resolve(__dirname, 'investor.html'),
                profile: resolve(__dirname, 'profile.html'),
                crud: resolve(__dirname, 'crud.html')
            }
        }
    }
});