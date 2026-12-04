# 目录页热词（data/hot-queries.json）

`catalog.html` 搜索框下方的热词 chips 由这个文件驱动，页面不再写死。改这个文件即可换热词，不用动 HTML/JS。

字段：
- `q`：展示并填入搜索框的俄语词
- `cat`：点击后要展开的分类 key（对应 `catalog.html` 里的 `data-cat`）；留空则只把词填进搜索框，不展开分类
- `n`：该词的真实搜索次数（仅记录，页面不显示）

## 换成真实数据（两周做一次即可）

1. GA4 → 探索 → 事件名 `catalog_search` → 维度 `query` → 指标「事件数」→ 导出 CSV
   （或 CRM → 询盘列表，把「产品/搜索词」列做透视计数后导出）
2. 在仓库根目录执行：

```
node tools/update-hot-queries.mjs <导出.csv> 8
```

3. 提交并推送，Render 会自动部署：

```
git add data/hot-queries.json && git commit -m "hot words: 更新为最近两周真实搜索词" && git push
```

脚本会按次数取前 8 个，并自动保留已有词条的 `cat` 分类映射。重点看 `status=request` 的词——那是顾客搜了但站上没有的词，优先补进 `js/site-2026.js` 的 `CAT_EXTRA` 别名库。
