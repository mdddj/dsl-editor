# DSL Editor

[![Deploy to GitHub Pages](https://github.com/mdddj/dsl-editor/actions/workflows/deploy.yml/badge.svg)](https://github.com/mdddj/dsl-editor/actions/workflows/deploy.yml)

一个面向 IntelliJ Platform Kotlin UI DSL v2 的可视化编辑器。  
你可以通过拖拽和属性面板搭建 `panel / group / row / control` 结构，实时生成 Settings / DialogWrapper 对应的 Kotlin 代码，并导出 JSON 草稿。

在线演示：

- GitHub Pages: https://mdddj.github.io/dsl-editor/

## 功能

- 受约束的 DSL2 表单编辑，不做自由像素级排版
- 拖拽构建 `group / row / control` 层级
- 右侧属性面板编辑标签、属性名、默认值、注释、条件联动
- 支持 `Settings` 和 `DialogWrapper` Kotlin 代码生成
- 支持应用级 `Application` 和项目级 `Project` 设置作用域切换
- 支持 Kotlin / JSON 高亮预览
- 自动缓存本地草稿，支持 JSON 导入导出
- 支持多文件导出和单文件合并导出

## 当前支持的 DSL2 节点

- 容器：`group`、`groupRowsRange`、`collapsibleGroup`、`indent`、`row`
- 输入控件：`textField`、`passwordField`、`checkBox`、`comboBox`、`radioButtons`、`intTextField`、`spinner`、`textArea`
- 辅助控件：`button`、`comment`、`commentRight`、`rowComment`、`contextHelp`

## 生成内容

默认会生成以下文件：

- `XxxConfigurable.kt`
- `XxxSettings.kt`
- `XxxDialogWrapper.kt`
- `XxxSettingsPanel.kt`
- `Xxx.draft.json`

也可以在工具栏里选择多个产物，合并导出成一个 bundle 文件。

## 本地运行

```bash
npm install
npm run dev
```

本地测试与构建：

```bash
npm test -- --run
npm run build
```

## 技术栈

- Vite
- React
- TypeScript
- Zustand
- @dnd-kit
- Vitest
- Playwright

## 部署

仓库已配置 GitHub Actions 自动部署到 GitHub Pages。  
推送到 `main` 分支后会自动执行：

1. `npm ci`
2. `npm run build`
3. 发布 `dist/` 到 GitHub Pages

工作流文件：

- [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)

## 适用场景

- IntelliJ 插件设置页原型设计
- Kotlin UI DSL v2 结构可视化编排
- Settings / Configurable / DialogWrapper 骨架代码快速生成

## 非目标

- 不追求 Swing 1:1 渲染还原
- 不覆盖全部 Kotlin UI DSL v2 API
- 不包含后端、协作和云端存储
