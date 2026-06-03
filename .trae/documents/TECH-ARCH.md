## 1. Architecture Design

纯前端单页应用，无需后端服务。采用原生HTML/CSS/JavaScript实现，数据存储在浏览器localStorage中。

```mermaid
graph TD
    A["用户浏览器"] --> B["index.html 入口"]
    B --> C["style.css 样式层"]
    B --> D["app.js 逻辑层"]
    B --> E["questions.js 数据层"]
    D --> F["localStorage 数据持久化"]
    D --> G["Canvas API 绘制仪表盘"]
```

## 2. Technology Description

- 前端：原生 HTML5 + CSS3 + JavaScript (ES6+)
- 无任何第三方库或框架
- 数据存储：浏览器 localStorage
- 图形绘制：HTML5 Canvas API
- 文件结构：
  - `index.html` - 页面结构
  - `style.css` - 样式定义
  - `app.js` - 应用逻辑（考试流程、答题、计分、历史记录）
  - `questions.js` - 题库数据（100道题硬编码）

## 3. 核心模块设计

### 3.1 数据模型

#### 题目数据结构
```javascript
{
  id: Number,           // 题目ID
  stage: String,        // 阶段: 'prepare' | 'start' | 'drive' | 'park'
  type: String,         // 题型: 'judge' | 'single'
  question: String,     // 题目内容
  options: Array,       // 选项（判断题为 ['正确', '错误']）
  answer: Number        // 正确答案索引 (0或1)
}
```

#### 考试记录数据结构
```javascript
{
  id: String,           // 记录ID（时间戳）
  date: String,         // 考试日期时间
  score: Number,        // 得分
  totalQuestions: Number, // 总题数
  correctCount: Number, // 正确数
  pass: Boolean,        // 是否及格
  duration: Number      // 用时（秒）
}
```

### 3.2 核心函数模块

| 模块 | 函数 | 功能描述 |
|------|------|----------|
| 题库管理 | `getQuestionsByStage(stage)` | 按阶段获取题目 |
| 题库管理 | `generateExamQuestions()` | 随机抽取40道题（每阶段10道） |
| 考试流程 | `startExam()` | 开始考试，初始化计时器 |
| 考试流程 | `submitAnswer(questionIndex, answerIndex)` | 提交答案，判断对错 |
| 考试流程 | `finishExam()` | 结束考试，计算分数 |
| 仪表盘 | `drawGauge(timeProgress, answerProgress, remainingTime)` | 绘制Canvas双环仪表盘 |
| 历史记录 | `saveExamRecord(record)` | 保存考试记录到localStorage |
| 历史记录 | `getExamRecords()` | 获取最近10条考试记录 |
| 历史记录 | `calculatePassRate()` | 计算及格率 |

### 3.3 页面状态管理

使用简单的状态对象管理应用状态：
```javascript
const appState = {
  currentPage: 'home',      // 当前页面: 'home' | 'exam' | 'result'
  currentQuestionIndex: 0,  // 当前题目索引
  examQuestions: [],        // 当前考试题目
  userAnswers: [],          // 用户答案
  startTime: null,          // 考试开始时间
  timerId: null,            // 计时器ID
  remainingTime: 2700,      // 剩余时间（秒），45分钟
  examResult: null          // 考试结果
};
```

## 4. Canvas 仪表盘实现

### 绘制逻辑
1. 外圈（时间进度）：从顶部开始顺时针绘制，剩余时间越少进度越少
2. 内圈（答题进度）：从顶部开始顺时针绘制，已答题数越多进度越多
3. 中央文字：显示剩余时间（分:秒格式）
4. 动画效果：使用 `requestAnimationFrame` 实现平滑过渡

### 配色方案
- 外圈背景：浅灰色 `#E5E6EB`
- 外圈进度：根据剩余时间变化（正常蓝色 `#165DFF`，<5分钟红色 `#F53F3F`）
- 内圈背景：浅灰色 `#E5E6EB`
- 内圈进度：绿色 `#00B42A`
- 中央文字：深灰色 `#1D2129`

## 5. localStorage 操作

### 存储键名
- `exam_records` - 考试历史记录数组

### 操作函数
- `saveExamRecord(record)` - 新增记录，保留最近10条
- `getExamRecords()` - 读取记录数组
- `clearExamRecords()` - 清空所有记录（可选功能）

## 6. 响应式设计要点

- 使用 `max-width: 1000px` 限制最大宽度，水平居中
- 媒体查询 `@media (max-width: 768px)` 适配移动端
- Canvas 尺寸根据容器宽度动态计算
- 按钮和选项使用 `min-height: 44px` 确保触摸友好
- 字体大小使用 `rem` 单位，支持根字体缩放
