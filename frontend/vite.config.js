import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
export default defineConfig({plugins:[vue({template:{transformAssetUrls:false}})],base:'/ui/',worker:{format:'es'},build:{outDir:'../public/ui',emptyOutDir:true,chunkSizeWarningLimit:1300},server:{proxy:{'/exercises':'http://127.0.0.1:8765','/api':'http://127.0.0.1:8765','/models':'http://127.0.0.1:8765','/login-hero.png':'http://127.0.0.1:8765','/motivation.jpg':'http://127.0.0.1:8765'}}});
