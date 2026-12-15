# JVS SPC UI

## 项目简介

JVS SPC UI 是一个基于 Vue 3 + TypeScript + Vite 构建的统计过程控制（SPC）前端应用。该应用专注于工业质量管控领域，提供完整的数据可视化、异常监控、检验管理等功能。

## 技术栈

- **框架**: Vue 3
- **语言**: TypeScript
- **构建工具**: Vite
- **样式**: SCSS
- **HTTP**: Axios
- **图标**: Iconfont
- **部署**: Docker (Nginx)

## 系统定位
这是一个面向制造质量管理的 SPC（统计过程控制）系统，核心目标是：
“检测数据采集 → 控制图监控 → 自动判异 → 异常工单 → 原因定位与处置 → 复检关闭”。

 **主要功能** 
- 检测中心按“产品 → 工序 → 检测项”建立质量检测结构。
- 配置检测项名称、单位、数据类型、抽样方式、子组大小、规格上下限、目标值、CPK目标和责任人。
- 当前演示项主要为计量型数据，支持 Xbar、R、S 控制图。
- 控制限可自动重新计算或手动设置，并支持固化。
- 支持多条 SPC 判异规则，包括：单点超出控制限
- 连续9点位于中心线同侧
- 连续6点递增或递减
- 连续14点交替变化
- A/B/C区相关判异规则


 **数据监控** 
- 提供总组数、受控/预警/失控样本、均值、标准差、最大/最小值、极差、Cp、Cpk、PPM等指标。
- 支持时间范围筛选。
- 数据来源支持 CSV、XLSX、XLS 文件导入和手工按组录入，并保留历史导入记录。
- 检测项可配置公开或自定义权限，自定义维度包括用户、角色、部门。
- 可设置异常发生时发送站内信及指定接收人。
- “总览看板”目前显示为开发中。


 **异常梳理** 
- 处理中心包含处理看板、异常列表和已处理列表。
- 看板展示待处理数、处理中数量、处理率、平均处理时长、异常趋势、等级分布及触发规则分布。
- 异常清单支持搜索、筛选、导出和分页。
- 异常详情包含原始检测值、规格限、控制限、偏离量、触发规则、前后数据和关联控制图。
- 异常处理采用完整闭环：异常触发
- 有效性确认
- 异常位置及等级确认
- 根本原因分析
- 临时措施
- 生产影响范围评估
- 处理措施与多次处理记录
- 复检合格后关闭工单



 **系统功能** 
- 系统管理组件管理：当前有公告、柱状图等组件，可编辑和设计。
- 默认首页：提供可配置的工作台，支持组件库、清空卡片、保存和恢复默认。
- 消息模板：支持按名称和类型查询、新增、编辑、删除模板；目前演示数据为站内信模板。
- 首页本身是可配置仪表盘，但当前账号首页基本为空。


## 功能模块

### 1. SPC工作台
- 产品树管理
- 控制图分析
- 数据导入
- 异常列表
- 消息配置

### 2. 异常中心
- 异常看板
- 异常列表
- 异常详情抽屉

### 3. 检验管理
- 检验表单

### 4. 系统管理
- 消息模板
- 系统配置
- 用户信息管理

### 5. 数据可视化
- 看板页面
- 动态页面设计
- 组件设计与管理



## 快速开始

### 环境要求

- Node.js 16+
- npm 或 yarn

### 安装依赖

```bash
npm install
# 或
yarn install
```

### 开发模式

```bash
npm run dev
# 或
yarn dev
```

### 构建生产版本

```bash
npm run build
# 或
yarn build
```

### Docker 部署

```bash
# 构建镜像
docker build -t jvs-spc-ui docker/

# 运行容器
docker run -d -p 80:80 jvs-spc-ui
```

## 项目结构

```
├── public/                 # 静态资源
│   └── jvs-ui-public/      # JVS UI 公共资源
│       ├── icon/           # 图标文件
│       ├── fonts/          # 字体文件
│       ├── img/            # 图片资源
│       └── cdn/            # CDN资源
├── src/
│   ├── api/               # API接口
│   ├── components/        # 公共组件
│   ├── const/             # 常量定义
│   ├── router/            # 路由配置
│   ├── store/             # 状态管理
│   ├── styles/            # 样式文件
│   ├── util/              # 工具函数
│   ├── views/             # 页面视图
│   ├── App.vue            # 根组件
│   └── main.ts            # 入口文件
├── docker/                # Docker配置
├── index.html             # HTML入口
├── package.json           # 项目配置
├── vite.config.ts         # Vite配置
└── tsconfig.json          # TypeScript配置
```

## 配置说明

### API配置

在 `src/api/request.ts` 中配置基础请求参数：

```typescript
const instance: AxiosInstance
// 配置请求拦截器和响应拦截器
```

### 路由配置

路由文件位于 `src/router/index.ts` 和 `src/router/page.ts`

### 环境变量

通过 `vite.config.ts` 配置环境变量

## 浏览器支持

- Chrome (推荐)
- Firefox
- Edge
- Safari


本项目适合用于学习 SPC 系统设计、质量管理数字化实践，也可以作为企业内部质量管理系统的一期基础版本。
![输入图片说明](https://foruda.gitee.com/images/1784949287377494612/e19fbeb3_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949306380907690/a703c2ec_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949314125189564/0d9b3b50_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949321738330002/f65585cf_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949341849893199/edc1f354_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949359921610561/3ed93c01_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949369952769375/18b95bf1_10006021.png "屏幕截图")
![输入图片说明](https://foruda.gitee.com/images/1784949379121907529/b3b0bd8a_10006021.png "屏幕截图")

## 许可证

本项目采用 Apache-2.0 开源协议。

## 贡献指南

欢迎提交 Issue 和 Pull Request。

## 联系方式

- 项目地址: https://gitee.com/software-minister/jvs-spc-ui
- 问题反馈: https://gitee.com/software-minister/jvs-spc-ui/issues


试用账号：微信扫码即可登陆，如需要账号密码试用，请二维码联系我们
技术交流与商务支持

<img width="200" height="343" alt="2026年12月15日" src="https://github.com/user-attachments/assets/ceb2f510-c9ff-46e8-bbc7-8fd71e77764e" />



联系商务

<img width="266" height="362" alt="微信图片_20261109113305_84_98" src="https://github.com/user-attachments/assets/3e59894a-fb74-4333-a288-4041d02a334b" />


官网：http://www.bctools.cn/

邮箱：13983607003@139.com

微信：ruanjbz



