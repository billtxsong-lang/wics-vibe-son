# wics-vibe-son
## 塔罗抽牌加载动画（tarot-loading）

页面加载时显示的抽牌动画：洗牌 → 展开成扇形 → 抽出一张 → 翻开，露出 22 张大阿卡纳里随机的一张，并显示中英文牌名，一直循环到加载结束。

- 预览：在仓库根目录运行 `python3 -m http.server`，打开 http://localhost:8000/tarot-loading/ （加 `?stay` 会一直停在动画上）
- 用法：

```html
<link rel="stylesheet" href="tarot-loading/tarot-loading.css">
<script src="tarot-loading/tarot-loading.js"></script>
<script>
  TarotLoader.show();                 // 开始加载动画，可传 { text: "正在加载" }
  // ……加载完成后
  TarotLoader.hide();                 // 淡出并移除
</script>
```

- 纯 HTML/CSS/JS，不需要安装任何依赖；系统开启“减少动态效果”时只做翻牌，跳过洗牌和扇形。

## 素材

- `assets/tarot/major/`：伟特塔罗（Rider-Waite-Smith，Pamela Colman Smith 1909 年绘）22 张大阿卡纳，720px，公有领域。来源：[mixvlad/TarotCards](https://github.com/mixvlad/TarotCards)
- `assets/tarot/back.png`：牌背，本项目原创设计
