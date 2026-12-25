# 毛玻璃和液态玻璃

两种材质，用处不同：

| | 毛玻璃 | 液态玻璃 |
|---|---|---|
| 写法 | `class="frost"` | `data-liquid` |
| 看起来 | 后面的画面化成一片柔和的颜色 | 后面的画面还认得出来，边缘像透镜一样弯，左上和右下有亮边 |
| 放什么 | 内容：侧栏、面板、表单、弹窗 | 控件：浮着的导航、底部页签、切换、滑块、播放条 |
| 像什么 | macOS 的侧栏和通知中心 | iOS 26 的页签栏和按钮 |

## 什么时候用

适合：后面有照片、视频、地图、封面图的页面。旅行、民宿、户外、音乐、相册、天气、家居控制、个人记录。

不适合：满屏表格和长文字的工作页、政务和医疗系统、要在旧电脑上跑的页面。这些用“苹果”或“简约”。纯白或纯色的背景上，玻璃只会变成一块灰，也不要用。

用户说“毛玻璃的后台”就照做，内容那块用起点里已有的厚玻璃，不改薄。

## 起点

```bash
node <本 skill 目录>/scripts/start.mjs index.html --from=glass                        # 展示页：照片铺满，玻璃导航、切换、滑块、订位面板
node <本 skill 目录>/scripts/start.mjs index.html --from=admin --look=毛玻璃
node <本 skill 目录>/scripts/start.mjs index.html --from=phone --look=液态玻璃 --wallpaper=mist
```

`admin` 和 `phone` 的背景是 `ui/wallpaper.jpg`。自带 `dunes` 沙丘、`hills` 绿丘、`delta` 河口、`mist` 雾河四张，都不用署名。`--wallpaper=` 也可以写自己图片的路径，`photo.mjs` 能找更多。

## 背景照片决定一半效果

- 选大块颜色、过渡柔和的：天空、沙丘、水面、雾、山。树叶、人群、街景这类细碎的，玻璃后面会很脏。
- 颜色有两三种，冷暖都有，玻璃才显得透。灰蒙蒙的照片出不来效果。
- 浅色后台要整张都亮的照片，用 `dunes`、`delta`、`mist`。下半截很暗的（比如 `hills`）会让玻璃下面发灰发黄，留给展示页首屏或深色。
- 不用彩色渐变和光斑代替照片，那是最常见的廉价做法。
- 照片和内容要有关系：天气用当地的天空，音乐用封面，民宿用现场。

## 规矩

1. **玻璃只放在浮着的一层。** 正文、列表、表格不做成一块块玻璃卡片。一屏最多三四块。
2. **玻璃里面不放玻璃。** 里面要分组，用一条线，或 `background: var(--on-glass)`。
3. **字看得清排在透明前面。** 字多的地方加厚：`.frost` 调 `--frost`（0.74 起，表格 0.84），液态玻璃调 `--tint`（0.46 起）。照片上的白字，下面垫一层从下往上变淡的黑色。
4. **字用实色。** 只用 `--glass-ink` 和 `--glass-ink-2`，不用半透明的灰。
5. **照片上的小控件用 `data-liquid="clear"`**，白字白图标，照片那一块要够暗。
6. **按钮。** 主按钮用实色，放在玻璃上面。要染色的玻璃按钮用 `data-liquid="tint"`，一屏一个。
7. **圆角套着算。** 里面的圆角等于外面的圆角减去间距。浮着的条做成胶囊，面板 20 到 28px。
8. **动起来要有弹性，但只在手碰到时。** 切换时滑块滑过去、略微过头再回来，400ms 左右；拖动时滑块微微变大。玻璃本身不飘、不闪、不循环。

## 自己加一块

```html
<link rel="stylesheet" href="ui/glass.css"><script src="ui/liquid-glass.js" defer></script>

<nav data-liquid style="border-radius: 28px">…</nav>
<fieldset data-liquid="clear" style="border-radius: 24px">…</fieldset>
<section class="frost" style="border-radius: 24px; padding: 24px">…</section>
```

圆角写在元素上，弯折会跟着圆角和大小算。页面后来才加进去的元素，调用 `LiquidGlass.liquid(元素)`。深色玻璃给外层加 `data-tone="dark"`。

`backdrop-filter` 的上级元素如果也有 `backdrop-filter`、`filter`、`opacity` 或 `mask`，里面那块就看不到页面背景。把上级的磨砂挪到它的 `::before` 上，`glass.css` 里的 `.frame` 就是这样写的。

## 浏览器

边缘弯折只有 Chrome、Edge 这类浏览器能显示。Safari、iPhone 和 Firefox 会自动换成毛玻璃，亮边和阴影还在。交付时告诉用户这一点。

系统里关了透明或开了高对比度的人，看到的是实色。`glass.css` 已经处理，自己加的玻璃用上面的写法就会一起生效。

`look.mjs` 会按真实像素量玻璃和照片上的字，看不清的列在“必须改”里。
