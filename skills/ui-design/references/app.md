# 后台、工具页和手机应用

`--from=admin` 生成的文件里有四个页面，靠地址里的 `#` 切换：`#overview` 概览、`#orders` 列表、`#returns` 逐条处理、`#settings` 设置。只留用得上的，其余连同菜单一起删掉；只有一个页面时，把侧栏也删掉。组件是 shadcn/ui 的样式（Basecoat），图标是 Lucide（线条）和 Phosphor（实心），图表是 Chart.js，布局用 Tailwind 类名。`ui/` 目录里的文件只调用，不修改。

正式项目用 React 时，同样的结构可以直接换成 shadcn/ui 的组件；用 Vue 时换成项目自己的组件库，间距和主次照旧。

## 每种页面怎么排

**概览。** 从上到下：一句结论（现在怎么样，有几件事要办）、一排连在一起的指标、一张占满宽度的主图、要处理的事。指标最多 4 个，每个都带比较对象。不要做成一排悬浮的卡片，也不要放四张一样大的小图。

**查找和维护**（订单、客户、合同）。一张表占满宽度。上面一行放页签、搜索、最多 2 个筛选，右上角一个主按钮。5 到 7 列，其余放进右侧面板。第一列是名称或编号，能点开。 以下布局、列数、尺寸与操作数量是原型起点，不是所有产品的硬性要求。

**逐条处理**（审批、工单、客服）。从 `#returns` 改。左边列表，右边当前这一条，按判断的顺序排：是什么和多少钱、理由、核对结果、依据。依据画成能直接读的样子，票据用 `bill()`，有几张就并排放几张。处理按钮固定在右下，写清结果，做完自动到下一条，给撤销。驳回要选原因。手机上先只有列表，点开后盖满全屏。

**填写**（申请、报名、预约）。表单一栏，宽 560px 左右，先填容易的。时间、规格做成能直接点的选项。右边放会跟着变化的结果。提交按钮写结果。

**盯着看**（监控、调度）。用“紧凑”。一张主图或主表占一半以上，面板之间用线分开，不留缝。有问题的排最前面。

**设置。** 左边是名称和说明，右边是控件，一项一行，整页宽 900px 以内。

## 手机应用怎么排

`--from=phone` 生成一个能用的记账应用，换成你的内容：`#today` 是首页，`#stats` 是统计，右下角的加号打开快速记录面板，改动存在本机。

- 首页第一眼只放一个数字或一件事，下面是列表。
- 最常做的那件事放在右下角的圆按钮上，两三步内做完，能用默认值的不要问。做完给撤销。
- 底部栏浮在内容上面：左边一条胶囊放 2 到 5 个页签（建议 2 到 4 个），右边一个圆按钮放主操作。选中的那格是灰底加主色，图标用实心的。每个页签都有真实的页面。页签写在 `<div data-bar>` 里，增减都不用改样式。
- 分类和列表前面的图标：圆底加实心图标，底色是图标颜色的淡色，写法照 `.mark`。颜色只用来分类，不要每行随便换。
- 手机上字大一档：列表 17px，次要文字 15px，首页大数字 44px。不要把电脑的 14px 搬过来。
- 统计页先用一句话说结论，再给图。
- 有效触控区域至少 44×44 CSS px。按钮要能用键盘触发。5 个底栏页签在小屏使用短名称，检查 320、375、430 和安全区，确保主操作不被挤出。
- `specimens/app/` 里有 12 张不同气质的应用图。照图改颜色、圆角、大字和图形，不照搬手机外框。

## 现成的功能

```js
views((id) => {})          // 菜单 <a href="#orders"> 切到 <section data-view id="orders" data-name="订单">
toast('已发货 3 单', { undo: () => {} })
trend('#sales', { data, label: 'day', series: { now: { label: '本期' }, last: { label: '上一期', dash: true } }, format: money })   // type: 'bar' 画柱状图
spark([3, 5, 4, 8])        // 小走势线，返回 SVG
status('待发货', 'wait')    // 状态文字：不写第二个参数是灰点；wait 要处理；bad 出错
openSheet({ title, note, body: 'html', actions: [{ label, primary: true, run: () => {} }] })   // 右侧面板
await confirmBox({ title, note, yes: '删除客户' })                                              // 不能撤销的操作才用
await askReason({ title, note, options: ['抬头不对', '超出标准'], yes: '驳回' })                    // 选原因，取消时得到 null
bill({ title: '电子发票', no, from, to, date, rows: [['餐费 8 人', 1264]], total: 1264, warn: '抬头不一致' })   // 票面，返回 HTML
queue('#returns', { rows, noun, open, search, line, detail, actions })                          // 逐条处理，写法照 #returns
openMenu(按钮, [{ label, icon, run, danger }])
command([{ label, icon, run }])                                                                 // ⌘K
esc(文字)  money(12.5)  count(1200)  icon('truck')  solid('house')                                              // 拼 HTML 时用户内容要过 esc
```

`dataTable` 的写法照起始页里的订单表。需要的容器：`data-tabs`、`data-search`、`data-filter="字段名"`、`data-grid`、`data-pager`、`data-bulk`，不需要的可以不放。

- 面板动作支持 Promise，成功才关闭；返回 false 保持面板。保存失败保留输入和焦点；业务已知错误由调用方给具体原因，结果未知先核对，不能自动重发。
- 队列执行中不重复提交；完成移到下一条。选择范围限于当前筛选结果，换页保留，改搜索、条件或页签清除；批量操作显示总数，区分没有记录和筛选无果。真实写入补服务端幂等与部分成功处理，见 interaction-design。
- 手机的分类是直接提交的按钮，不用选择即提交的单选框；金额进度以 scaleX 呈现，减少动态时直接到终点。

## 组件写法

```html
<button class="btn">主按钮</button>
<button class="btn" data-variant="outline">一般</button>      <!-- 浅灰底；“通用”“直角”“杂志”是白底描边。还有 ghost、link、destructive -->
<button class="btn" data-variant="ghost" data-size="icon" aria-label="设置"><i data-lucide="settings"></i></button>

<div role="group" class="field"><label for="n">联系人</label><input id="n" type="text"><p>印在面单上</p></div>
<div role="group" class="field" data-invalid><label for="p">手机</label><input id="p" aria-invalid="true"><p role="alert">少了一位数字</p></div>
<select class="select"><option>全部来源</option></select>
<textarea class="textarea"></textarea>
<div class="input-group"><input type="search" placeholder="搜订单号"><span data-align="start"><i data-lucide="search"></i></span></div>
<i data-lucide="search"></i> <i data-solid="house"></i>       <!-- 线条图标给按钮和菜单，实心图标给手机页签和分类。实心的名字在 ui/solid.js 里查 -->
<label class="flex items-center gap-2"><input type="checkbox" class="input"> 记住我</label>   <!-- role="switch" 变成开关，type="radio" 是单选 -->

<div class="tabs"><div role="tablist"><button role="tab" aria-selected="true">7 天</button><button role="tab" aria-selected="false">30 天</button></div></div> <!-- 分段按钮组支持 2 到 8 项 -->
<div class="table-container rounded-lg border"><table class="table">…</table></div>
<div class="card"><header><h2>标题</h2><p>说明</p></header><section>内容</section><footer>…</footer></div>
<section class="empty"><header><figure><i data-lucide="inbox"></i></figure><h3>还没有客户</h3><p>导入表格，或手动添加第一个。</p></header><footer><button class="btn">添加客户</button></footer></section>
<div class="alert"><i data-lucide="info"></i><h2>标题</h2><p>说明</p></div>
<button class="btn" data-tooltip="复制">…</button>
<div class="skeleton h-4 w-40"></div>
```

颜色只用主题里的名字：`bg-background`、`bg-muted`、`text-foreground`、`text-muted-foreground`、`bg-primary`、`text-destructive`、`border-border`。不写具体色值，这样换样子和深色都不会坏。

## 细节

- 字号只用 `text-xs` 12、`text-sm` 14、`text-base` 16、`text-xl` 20（页面标题）、`text-3xl` 30（关键数字）。表格和正文是 14。行高已经按中文配好，不另写 `leading-*`，也不调字距。
- 粗细只用三档：正文 400，按钮和当前项 500，标题和关键数字 600。
- 间距只用 4 的倍数：图标和字 8，同组控件 8，标题到内容 16，两块之间 32。
- 不另外引入字体。默认是系统字体，数字和中文是一套；需要特别字体的样子已经配好。
- 数字列右对齐，加 `tabular-nums`。空值全表统一写“无”。
- 卡片只用在真正独立的东西上。概览里的列表用一条线分开就够了。
- 能撤销的操作不弹窗，做完给撤销。不能撤销的才用 `confirmBox`，按钮写清后果。
- 筛选后没结果和本来就没有，写不同的话。
- 加载超过 300ms 才显示骨架，形状和真实内容一致。
- 菜单里的每一项都要有对应的页面。没做的不要放上去。
