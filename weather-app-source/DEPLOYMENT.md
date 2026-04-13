# 天气穿搭推荐系统

一个基于 React + TypeScript + Vite 的智能穿搭推荐应用，根据天气情况自动推荐合适的穿搭方案。

## 功能特性

- 🌤️ **智能天气获取**: GPS 自动定位 / IP 回退 / 手动输入城市
- 🌡️ **详细天气信息**: 温度、湿度、风速、能见度、UV 指数、体感温度
- 👔 **智能穿搭推荐**: 基于温度区间、天气状况、风格偏好生成穿搭方案
- 👕 **衣橱管理**: 上传衣物图片、分类、颜色、季节、风格标签
- 🎯 **衣橱匹配**: 推荐时优先匹配用户衣橱中的单品
- 📜 **历史记录**: 保存穿搭方案、收藏功能、按收藏筛选
- ⚙️ **个性化设置**: 风格偏好、温度单位、默认城市、GPS 开关
- 📱 **响应式设计**: 完美适配移动端和桌面端

## 技术栈

- React 18 + TypeScript
- Tailwind CSS v4
- Vite
- Sonner (消息提示)
- lucide-react (图标)
- react-router-dom (路由)

## 本地运行

### 安装依赖
```bash
cd frontend
npm install
```

### 开发模式
```bash
npm run dev
```

### 生产构建
```bash
npm run build
```

### 预览生产构建
```bash
cd dist
node server.js
```

## 部署到 GitHub Pages

### 方法一：使用 GitHub Desktop（推荐新手）

1. **下载 GitHub Desktop**
   - 访问 https://desktop.github.com/
   - 下载并安装 GitHub Desktop

2. **创建 GitHub 仓库**
   - 登录你的 GitHub 账号
   - 点击 "+" → "New repository"
   - 仓库名称：`weather-outfit-app`
   - 选择 Public 或 Private
   - 点击 "Create repository"

3. **上传项目**
   - 在 GitHub Desktop 中选择 "Add an Existing Repository from your Hard Drive"
   - 选择 `D:\qqqq\product----main` 目录
   - 填写仓库名称和描述
   - 点击 "Create Repository and Add Remote"

4. **推送到 GitHub**
   - 在 GitHub Desktop 中点击 "Publish repository"
   - 等待上传完成

### 方法二：使用命令行（推荐有经验的用户）

1. **安装 Git**
   - 访问 https://git-scm.com/download/win
   - 下载并安装 Git for Windows

2. **配置 Git**
   ```bash
   git config --global user.name "你的用户名"
   git config --global user.email "你的邮箱@example.com"
   ```

3. **初始化仓库**
   ```bash
   cd D:\qqqq\product----main
   git init
   git add .
   git commit -m "Initial commit"
   ```

4. **连接 GitHub 仓库**
   ```bash
   # 在 GitHub 创建新仓库后，复制仓库 URL
   git remote add origin https://github.com/你的用户名/weather-outfit-app.git
   git branch -M main
   git push -u origin main
   ```

### 方法三：直接上传（最简单）

1. **创建 GitHub 仓库**
   - 访问 https://github.com/new
   - 创建新仓库 `weather-outfit-app`

2. **压缩项目文件**
   - 选择 `D:\qqqq\product----main` 目录
   - 右键 → 发送到 → 压缩(zipped)文件夹
   - 重命名为 `weather-outfit-app.zip`

3. **上传到 GitHub**
   - 在 GitHub 仓库页面点击 "uploading an existing file"
   - 拖拽 `weather-outfit-app.zip` 到上传区域
   - 点击 "Commit changes"

## 部署到 GitHub Pages

### 步骤：

1. **构建项目**
   ```bash
   cd frontend
   npm run build
   ```

2. **启用 GitHub Pages**
   - 进入 GitHub 仓库设置
   - 点击左侧 "Pages"
   - 在 "Build and deployment" 下：
     - Source: 选择 "Deploy from a branch"
     - Branch: 选择 "main"
     - Folder: 选择 "/ (root)" 或 "/frontend/dist"
   - 点击 "Save"

3. **等待部署**
   - GitHub 会自动构建和部署
   - 几分钟后，你的网站会在线上：
     `https://你的用户名.github.io/weather-outfit-app/`

## 其他部署选项

### Vercel（推荐）
```bash
npm install -g vercel
cd frontend
vercel --prod
```

### Netlify
```bash
npm install -g netlify-cli
cd frontend/dist
netlify deploy --prod
```

## 项目结构

```
product----main/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   └── Index.tsx       # 主页面和业务逻辑
│   │   ├── types/
│   │   │   └── index.ts          # 类型定义
│   │   ├── App.tsx                # 路由配置
│   │   ├── main.tsx               # 应用入口
│   │   └── index.css              # Tailwind 样式
│   ├── public/
│   │   └── vite.svg              # 网站图标
│   ├── dist/                      # 构建输出目录
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── README.md
└── .gitignore
```

## 开发说明

- 所有页面逻辑都在 `frontend/src/pages/Index.tsx` 中
- 天气渐变色在 `frontend/src/index.css` 中定义
- 数据通过 localStorage 持久化，键名以 `woa_` 前缀
- 天气获取为模拟实现，可替换为真实 OpenWeatherMap API

## License

MIT