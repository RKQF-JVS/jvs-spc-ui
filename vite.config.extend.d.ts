/**
 * 扩展 viteconfig
 * 设置 indexPath
 * 打包入口文件路径
 */
import type { ResolvedConfig } from 'vite';
export interface ViteConfigExtendOptions {
    indexPath: string;
}
export default function viteConfigExtend(options?: ViteConfigExtendOptions): {
    name: string;
    configResolved(config: ResolvedConfig): void;
    closeBundle(): void;
};
