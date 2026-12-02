#!/usr/bin/env node
// 一键发布 Windows 安装包到 GitHub Releases
// 用法：先修改 package.json 的 version，然后执行 `npm run release`
import { execSync } from 'node:child_process'

const mirrorEnv = {
  ELECTRON_MIRROR: 'https://npmmirror.com/mirrors/electron/',
  ELECTRON_BUILDER_BINARIES_MIRROR: 'https://npmmirror.com/mirrors/electron-builder-binaries/'
}

function run(cmd, env) {
  execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...mirrorEnv, ...env } })
}

let token = process.env.GH_TOKEN
if (!token) {
  try {
    token = execSync('gh auth token', { encoding: 'utf8' }).trim()
  } catch {
    console.error('未找到 GitHub 令牌。请先运行 `gh auth login`,或设置 GH_TOKEN 环境变量。')
    process.exit(1)
  }
}

console.log('▶ 构建并打包…')
run('npm run build')
console.log('▶ 上传到 GitHub Releases…')
run('npx electron-builder --win --publish always', { GH_TOKEN: token })
console.log('✅ 发布完成,旧版本用户下次启动即可收到更新提示。')
