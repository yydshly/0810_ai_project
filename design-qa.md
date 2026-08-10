# 《字在轮上》地点探索增量设计 QA

- Source visual truth: `C:\Users\PUA\.codex\generated_images\019fdd13-1de0-76e3-9c08-139899356a97\exec-7ef0876b-1b78-4aa2-a2df-143ece35cf6a.png`
- Implementation screenshot: `prototypes/wang-zhen-g3p/qa/p00-location-card-viewport.png`
- Choice-state screenshot: `prototypes/wang-zhen-g3p/qa/p05-choice-selected-viewport.png`
- Combined comparison: `prototypes/wang-zhen-g3p/qa/design-comparison-p00.png`
- Viewport: P00 `1440 × 1100` CSS px；P05 `1280 × 900` CSS px；device density `1×`
- Pixel dimensions: source `1672 × 941`；P00 implementation `1440 × 1100`；P05 implementation `1280 × 900`
- State: P00 市集已查看、D 层线索 `1 / 4`；P05 `WZ-C01-A` 已选择但尚未锁定

## Full-view comparison evidence

源图只定义 D 层艺术气氛，不是完整界面稿。实现保留其深蓝、铜金、木活字工作台语汇，同时把现代档案框架、地点沙盘和四层文字标签置于清晰的产品层级。背景图经过暗化后没有冒充史实证据；地点节点、地点卡、D 层线索与 B 层边界在同一视野内可辨。桌面视口没有横向溢出。

## Focused interaction evidence

无需额外裁切：P00 截图中四个地点节点、当前金色选中态、青色已查看态、地点卡的 D/B 双标签及 `1 / 4` 汇总均可直接读清。P05 独立截图覆盖了主选择的未锁定状态、隐藏输入与可用确认按钮。

## Required fidelity surfaces

- Fonts and typography: 延续项目系统字体栈；标题、地点名、边界说明和小号 ID 层级清楚，无截断或异常换行。
- Spacing and layout rhythm: 地图、地点卡、线索汇总按操作顺序垂直衔接；桌面与 `390 × 844` 窄屏均无横向溢出。
- Colors and tokens: 金色只表示当前选中，青色表示累计已查看；A/B/C/D 仍以文字标签为主，颜色仅辅助。
- Image quality and asset fidelity: 使用既有项目内 D 层 AI 背景，无新增外部资产；原图裁切清晰，暗化程度足以保证文字可读。
- Copy and content: 每条线索明确称为“抽象关系线索”，同时显示不能推出的 B 层边界；主按钮固定为“开始查看材料”，不暗示线索改变后续。

## Interaction and browser checks

- 首次查看书坊、市集后累计为 `2 / 4`；重复点击市集仍为 `2 / 4`。
- 开始按钮始终可用，地点探索不构成门禁。
- P03 声明必须确认；P05 选择后输入仍显示“已锁定 · 待揭示”。
- `390 × 844` 验证中 `clientWidth = scrollWidth = 375`，四节点均在可视宽度内。
- 浏览器控制台 warning/error：0。

## Comparison history

- Pre-QA audit: 窄屏曾出现 `scrollWidth 525 > clientWidth 375`；修复外层最小宽度与四节点窄屏位置，并去除重复 `aria-live`。
- Post-fix evidence: `p00-location-exploration-mobile.png` 与实时尺寸检查确认 `375 = 375`；P00 和 P05 最终截图未发现可执行的 P0/P1/P2 问题。

## Findings

- 无待处理 P0、P1 或 P2。
- P3：后续可单独微调山脊/田地小标签在不同显示器上的对比度，不影响本轮交付。

final result: passed
