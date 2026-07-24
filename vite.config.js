import { resolve } from 'path';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import viteConfigExtend from './vite.config.extend';
// 后端网关地址（jvs 统一网关）
const url = 'http://10.0.0.160:10000';
// 文件服务地址
const fileUrl = 'http://10.0.0.160:9000';
// 项目名称（用于打包产物路径）
const path = 'jvs-spc-ui';
// https://vite.dev/config/
export default defineConfig({
    define: {
        'process.env': process.env,
    },
    esbuild: {
        jsxFactory: 'h',
        jsxFragment: 'Fragment',
        jsxInject: "import { h } from 'vue';",
    },
    plugins: [
        vue({
            script: {
                defineModel: true,
                propsDestructure: true,
            },
        }),
        viteConfigExtend({
            indexPath: `${path}/index.html`,
        }),
    ],
    resolve: {
        alias: {
            '@': resolve(__dirname, './src'),
        },
    },
    server: {
        host: '0.0.0.0',
        port: 10014,
        proxy: {
            // SPC 业务接口
            '/jvs-spc': {
                target: url,
                rewrite: (path) => path.replace(/^\/jvs-spc/, '/jvs-spc'),
            },
            // jvs 系统接口（登录/用户/租户/权限）
            '/jvs-system': {
                target: url,
                rewrite: (path) => path.replace(/^\/jvs-system/, '/jvs-system'),
            },
            // 认证中心
            '/auth': {
                target: url,
                rewrite: (path) => path.replace(/^\/auth/, '/auth'),
            },
            '/api': {
                target: url,
                rewrite: (path) => path.replace(/^\/api/, '/api'),
            },
            '/mgr': {
                target: url,
                rewrite: (path) => path.replace(/^\/mgr/, '/mgr'),
            },
            // 文件服务
            '/jvs-oss': {
                target: fileUrl,
                rewrite: (path) => path.replace(/^\/jvs-oss/, '/jvs-oss'),
            },
            // 公共静态资源
            '^/jvs-public': {
                target: fileUrl,
                rewrite: (path) => path.replace(/^\/jvs-public/, '/jvs-public'),
            },
        },
    },
    css: {
        preprocessorOptions: {
            scss: {
                api: 'modern-compiler',
                additionalData: '@use "@/styles/mixin.scss" as *;',
            },
        },
    },
    build: {
        chunkSizeWarningLimit: 1500,
        emptyOutDir: true,
        outDir: 'docker/dist',
        assetsDir: path + '/static',
        rollupOptions: {
            output: {
                manualChunks(id) {
                    const temp = typeof id === 'string' ? id : id.id;
                    if (temp.includes('node_modules')) {
                        return temp.split('node_modules/')[1].split('/')[0];
                    }
                },
            },
        },
    },
});
