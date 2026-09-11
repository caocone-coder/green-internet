# 绿色上网

## 项目说明
讯飞AI学学习平板的「绿色上网」功能移动端原型，包含浏览记录查看、网址预览和防作弊守护功能。

## 技术栈
- 单文件 HTML
- Tailwind CSS（CDN）
- 纯 JavaScript
- 字体：Noto Sans SC
- 移动端适配：390px 宽度

## 目录结构
```
index.html                # 绿色上网主原型（浏览记录 + 网址预览）
anti-cheat-guardian.html  # 防作弊守护原型
.claude/settings.local.json  # Figma MCP 权限配置
```

## 部署
- 平台：GitHub Pages
- 仓库：caocone-coder/green-internet

## 注意事项
- Tailwind CSS 通过 CDN 加载，无需本地安装
- 多页面通过 JS show/hide 切换
- 防作弊守护的需求文档在 `../anti-cheating-guard/# 需求说明.md`
- 设计稿来自 MasterGo/Figma
