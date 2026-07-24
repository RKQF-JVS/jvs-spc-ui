/**
 * 扩展 viteconfig
 * 设置 indexPath
 * 打包入口文件路径
 */

import fs from 'node:fs'
import path from 'node:path'
import type { ResolvedConfig } from 'vite'

export interface ViteConfigExtendOptions {
  indexPath: string
}

export default function viteConfigExtend(options?: ViteConfigExtendOptions) {
  let _config: ResolvedConfig
  const _options = options
  return {
    name: 'index-path-extend',
    configResolved(config: ResolvedConfig) {
      _config = config
    },
    closeBundle() {
      if (_config.command == 'build' && _options) {
        if (_options.indexPath) {
          try {
            fs.renameSync(
              path.resolve(_config.root, _config.build.outDir, 'index.html'),
              path.resolve(_config.root, _config.build.outDir, _options.indexPath),
            )
            console.warn(`indexPath: ${_options.indexPath}`)
          } catch (error) {
            console.warn('error = ' + error)
          }
        }
      }
    },
  }
}
