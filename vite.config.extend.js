/**
 * 扩展 viteconfig
 * 设置 indexPath
 * 打包入口文件路径
 */
import fs from 'node:fs';
import path from 'node:path';
export default function viteConfigExtend(options) {
    let _config;
    const _options = options;
    return {
        name: 'index-path-extend',
        configResolved(config) {
            _config = config;
        },
        closeBundle() {
            if (_config.command == 'build' && _options) {
                if (_options.indexPath) {
                    try {
                        fs.renameSync(path.resolve(_config.root, _config.build.outDir, 'index.html'), path.resolve(_config.root, _config.build.outDir, _options.indexPath));
                        console.warn(`indexPath: ${_options.indexPath}`);
                    }
                    catch (error) {
                        console.warn('error = ' + error);
                    }
                }
            }
        },
    };
}
