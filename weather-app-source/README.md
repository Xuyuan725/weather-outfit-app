# 穿搭助手 - 天气穿搭推荐系统

## 项目结构

```
frontend/
  src/
    pages/
      Index.tsx          # 主入口，包含所有视图组件
    types/
      index.ts           # 全局类型定义
    index.css            # Tailwind v4 主题样式
    main.tsx             # React 入口
    App.tsx              # 路由配置
  index.html
  vite.config.ts
  tsconfig.json
```

## 功能特性

- **天气获取**: GPS 自动定位 / IP 回退 / 手动输入城市
- **天气展示**: 温度、湿度、风速、能见度、UV 指数、体感温度
- **智能穿搭推荐**: 基于温度区间、天气状况、风格偏好生成穿搭方案
- **衣橱管理**: 上传衣物图片、分类、颜色、季节、风格标签
- **衣橱匹配**: 推荐时优先匹配用户衣橱中的单品
- **历史记录**: 保存穿搭方案、收藏功能、按收藏筛选
- **个性化设置**: 风格偏好、温度单位、默认城市、GPS 开关
- **离线支持**: localStorage 缓存天气数据
- **自动刷新**: 每 30 分钟自动更新天气
- **天气预警**: 雨天、雪天、大风特殊提醒

## 技术栈

- React 18 + TypeScript
- Tailwind CSS v4 (自定义主题令牌)
- Vite
- Sonner (消息提示)
- lucide-react (图标)
- react-router-dom (HashRouter)

## 主要文件

- `frontend/src/pages/Index.tsx` — 所有页面和业务逻辑（HomeView / WardrobeView / HistoryView / SettingsView）
- `frontend/src/types/index.ts` — 全局类型
- `frontend/src/index.css` — Tailwind v4 主题配置，天气渐变色定义

## 代码生成指南

- 所有页面内联在 `Index.tsx` 中，不单独创建页面文件
- 天气渐变色在 `index.css` 的 `@layer utilities` 中定义
- 所有数据通过 localStorage 持久化，键名以 `woa_` 前缀
- 天气获取为模拟实现，可替换为真实 OpenWeatherMap API
- 穿搭推荐引擎在 `generateOutfit()` 函数中
