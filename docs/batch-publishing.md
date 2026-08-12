# Manifest 驱动的批量上站

`site-manifest.json` 是每个站的发布合同。站点信息、官方链接、语言、分类、主题、来源包、素材和文章发布状态都从这里读取；框架代码不再为每个游戏手改。

## 新站输入包

每个新站准备以下内容：

1. `site-manifest.json`：从仓库样例复制并替换。
2. `src/locales/<locale>.json`：每个已发布语言一份完整 UI 文案。
3. `src/content/wiki/<locale>/<category>/<slug>.mdx`：一个搜索意图一个页面。
4. `src/assets/covers/`：与页面意图匹配、来源和权利状态明确的素材。

语言数量不固定。英语是默认基础语言；其他语言只有在搜索、访问或社区讨论需求接近头部语言，并且有可靠素材与本地化能力时才加入。最后一两名与头部差距明显时不发布；数据接近时可以同时发布。

## 发布状态

- locale/category：`draft` 不生成路由，`published` 才进入站点。
- page：`draft`、`review` 都不生成文章 URL，只有 `published` 会进入路由和 sitemap。
- 文章翻译：缺少本地化 MDX 时不生成该语言文章 URL，不用英文正文伪装译文。
- UI 文案：允许缺少少量 key 时回退英文，这不会创建新的文章 URL。

## 来源和素材规则

每个发布页面必须填写 `intentId`、`sourcePackId`、`heroAssetId` 和 `contentFile`。来源包记录来源类型、URL、用途、核查日期和证据状态；素材记录文件、来源、画面主体、意图匹配与权利状态。

生产模式禁止：

- `template-demo` 或 `pending` 证据；
- `example.com` 等占位链接；
- `pending` 或模板演示素材权利状态；
- 同一语言中把一张主图用于两个不同搜索意图；
- 未登记的 MDX、缺失的图片、旧游戏名残留；
- 40-60 字符之外的 title、140-160 字符之外的 description。

## 一次新站流程

先把 MDX、语言文件和素材放入仓库，再执行：

```bash
pnpm init-site --manifest ./incoming/site-manifest.json --dry-run
pnpm init-site --manifest ./incoming/site-manifest.json
pnpm release-check
```

`--dry-run` 只验证，不替换当前 Manifest。`release-check` 依次执行站点校验、单元测试、Astro 类型检查、Lint、生产构建和构建产物检查。

通过后再提交 Git。连接 GitHub 的 Vercel 或 Cloudflare Pages 会自动构建；域名 DNS、GA、Search Console 和 sitemap 只需按新域名配置一次，不需要每次增加页面都重复设置。

## 自动闸门检查什么

`pnpm validate:site` 检查输入层：JSON Schema、语言/分类、来源包、素材、发布状态、MDX frontmatter、重复图片和旧游戏词。

`pnpm validate:build` 检查输出层：Manifest 中的文章是否真实构建、缺译文时是否没有伪 URL、本地化法律页是否正常、canonical 与 sitemap 是否匹配。

CI 只运行一个命令：

```bash
pnpm release-check
```

任何一项失败都不能部署为正式站。
