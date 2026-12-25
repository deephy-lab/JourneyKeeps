# JourneyKeeps · 旅途拾光

**英文名称：JourneyKeeps** · **中文名称：旅途拾光** · **仓库：[deephy-lab/JourneyKeeps](https://github.com/deephy-lab/JourneyKeeps)** · **在线站点：[deephy-lab.github.io/JourneyKeeps](https://deephy-lab.github.io/JourneyKeeps/)**

JourneyKeeps combines “journey” and “keepsakes”: a local-first studio for creating, collecting, and exporting railway and flight keepsake tickets.

“旅途拾光”寓意把旅途中的片段拾起，留成一张张值得珍藏的纪念票。项目原名为“旅笺 RailMemo”，已有收藏和 JSON 备份格式继续兼容。

一个旅行纪念工作台，把旅途信息制作成可收藏、下载或打印的火车票与登机牌，可直接在 GitHub Pages 在线使用，也可在本机运行。页面入口为 `index.html`，原有 `train-ticket-generator.html` 地址会自动跳转到新入口。

生成内容用于个人纪念与创作，不作为实际乘车、登机或报销凭证。

## 在线使用

打开 [deephy-lab.github.io/JourneyKeeps](https://deephy-lab.github.io/JourneyKeeps/) 即可使用，无需安装。站点由 GitHub Pages 从 `main` 分支根目录发布，推送到 `main` 后自动更新。

收藏保存在当前浏览器的本地存储中，并按访问地址区分：在线站点与本机 `localhost` 的收藏互不相通，可使用 JSON 导出、导入在两者之间迁移。

## 本地运行

安装 Node.js 18 或更高版本，然后在项目目录执行：

```sh
npm start
```

也可以直接运行：

```sh
node server.mjs
```

浏览器打开 [旅途拾光工作台](http://localhost:8765/)。日常使用无需构建，也无需安装第三方依赖。

本地服务默认使用端口 `8765`，仅监听 `127.0.0.1`，可通过环境变量 `PORT` 更换端口。停止服务时在终端按 `Ctrl+C`。

推荐通过本地服务访问。直接双击 HTML 使用 `file://` 打开时，部分浏览器可能限制图片加载或画布图片导出。

## 制作一张纪念票

1. 选择火车票或登机牌，填写乘客、路线、日期和座位等信息。
2. 选择车型或航空公司；火车模板目前仅开放 CR450AF、CR450BF 两款，其余 21 款车型在选择器中置灰为“暂不开放”，旧收藏或导入数据若使用未开放车型会按 CR450AF 绘制和保存；登机牌提供 24 家航司的票样参考模板和 21 款飞机图稿，飞机图鉴目前仅开放 C909、C919 两款，其余 19 款置灰为“暂不开放”，未开放机型在加载、绘制和保存时回退为 C909。
3. 在实时预览中检查排版，按需放大查看；可切换预览底色，底色设置不会改变下载图片。
4. 使用起终点交换功能快速调整方向，或选择趣味灵感路线开启一段想象中的旅程。
5. 将满意的票面加入收藏，或直接下载 PNG。

灵感路线是创作示例，不是实时班次、票价或时刻表，请自行核对真实出行信息。

## 航司票样与飞机图稿（v2.1）

切换到“登机牌”，在“编辑航程”的航空公司下拉框中选择航司，票面会自动切换为对应的实物票样结构。航司按中国内地、港澳台地区和国际航司分组；页面不再另设航司图鉴，避免同一选择出现两套入口。

| 范围 | 已提供的航司 |
| --- | --- |
| 中国内地（9 家） | 国航 CA、南航 CZ、东航 MU、海航 HU、厦航 MF、川航 3U、深航 ZH、春秋 9C、吉祥 HO |
| 港澳台地区（3 家） | 国泰 CX、长荣 BR、中华 CI |
| 国际（12 家） | 汉莎 LH、英国航空 BA、荷兰皇家航空 KL、全日空 NH、日本航空 JL、美国航空 AA、美国联合航空 UA、达美 DL、澳洲航空 QF、泰国国际航空 TG、加拿大航空 AC、沙特阿拉伯航空 SV |

24 家航司分别依据真实纸质登机牌重绘，区分横票、竖票、窄条收据、左右存根、品牌栏、字段顺序和重点框。国航采用本轮提供的实物照片，复现为深蓝通栏、左主联和右存根的横向双联票；深航依据香港 HAS 签发的 ZH9096 实物票，使用白色热敏纸、宽主联和右存根；全日空、美国航空、泰航保留各自样本中的竖向或长条形态。导出尺寸随模板变化。同一航司在不同机场、年代和舱位使用的票纸可能不同，当前版本并非各航司现行唯一标准，也不覆盖全球所有航司。

“飞机照片图鉴”提供 21 款机型图稿，新增 A220-300、A330-900、A340-600、737 MAX 8、747-8、777-9、E195-E2、CRJ900 和 ATR 72-600。图鉴支持制造商和机型特征搜索。图稿与票样都已保存到项目中，预览、导出无需访问图片来源网站。

页面中的飞机图稿和火车票底图已替换为非实拍素材：21 款飞机图为 AI 生成图（`assets/images/aircraft/art/`，由生图工具按机型特征生成，再重编码为 JPEG），火车票底图统一使用 `assets/images/rail/trains/` 提供的 9 张列车图片，23 种车型按列车家族映射到这 9 张图。原来的 21 张飞机实拍照片仍保存在 `assets/images/aircraft/photos/*.jpg`，作为来源参考与备用图，`assets/data/aircraft-models.json` 的 `reference` 字段继续记录其作者、许可与来源链接；`art` 字段记录生成图的来源、提示词和飞机在画面中的位置，票面会围绕该位置裁切天空，使底图适配横票、竖票而不裁到飞机。早期的 23 张列车实拍参考照片不随仓库分发，页面也不再加载。

- 点击机型，将飞机照片作为主联的大幅淡化底图，不再放入独立小图片框。可切换“柔和底图”“较清晰底图”“纯净票面”；前两种模式都会保留白色洗层，确保航程字段可读。
- 飞机图稿的涂装为示意配色，不对应任何航司；选择航司不会自动更换涂装，也不代表该航班实际使用此机型。C909 图稿按 ARJ21-700 外形绘制。
- 登机组别、序号、机型和照片风格随草稿、收藏与 JSON 备份保存。旧备份继续兼容，缺少机型时默认 A320neo 与淡化背景。
- 单张、批量导出及放大预览等待照片加载完成；加载失败时可重试或选择纯净票面。

飞机图稿与列车图片是额外的纪念创作元素，重绘模板保留纪念标识，不复制参考票中的旅客身份字段。参考来源与具体布局见 [登机牌来源复核清单](docs/boarding-pass-source-audit.md)、[国内及地区航司票样](docs/boarding-domestic.md)、[国际航司票样](docs/boarding-international.md)、[飞机照片来源](docs/aircraft-models.md)。

## 收藏与备份

- 火车票和登机牌分别管理收藏，每类最多 100 张。
- 支持搜索、排序与重新编辑；从收藏进入编辑后，保存会更新原来的记录。
- 删除后可使用界面提供的撤销操作恢复。
- 收藏会自动存入当前浏览器的本地存储。更换浏览器、设备、访问地址或清理网站数据后，原收藏可能无法访问或丢失。
- 使用 JSON 导出保存备份，再通过 JSON 导入恢复或迁移收藏。建议在清理浏览器数据前备份。

## 下载与打印

- 单张下载：将当前票面导出为 PNG 图片。
- 批量下载：将收藏导出到文件夹，或打包成 ZIP；具体可用方式取决于浏览器支持情况。
- 文件夹导出不依赖 ZIP 库，可用于离线批量保存。
- 打印：使用打印功能，在浏览器打印对话框选择“另存为 PDF”即可保存文档。

导出前请检查预览中的姓名、日期、路线与座位。不同浏览器或本机字体可能影响最终排版，打印时也请核对纸张、缩放与边距。

## 图片识别

可使用 OCR 从票据图片辅助提取信息。首次使用需要联网下载识别引擎及相关资源，加载时间取决于网络状况。

识别结果可能出现错字、漏字或字段对应错误，尤其是模糊图片、特殊字体与复杂背景。请核对识别结果后再保存或导出。

## 联网与本地数据

页面的基础编辑、预览和收藏功能在本地工作，使用本机字体。OCR 和 ZIP 打包使用的外部资源通过 CDN 加载，需要联网；文件夹批量导出不依赖 ZIP。

航司票样、飞机照片与对应数据均为本地资源；来源链接只在主动点击时打开。

收藏保存在浏览器中，不会因为关闭页面而自动同步到项目目录。JSON 备份是迁移和保留收藏的推荐方式。

## 项目结构

```text
index.html                        页面入口
train-ticket-generator.html       旧入口地址，自动跳转到 index.html
server.mjs                        本地静态服务
package.json                      启动与开发命令
assets/
  css/studio.css                  工作台样式
  js/                             页面脚本
    studio-layout.js              工作台布局
    studio.js                     工作台交互与收藏管理
    rail-engine.js                火车票生成逻辑
    air-engine.js                 登机牌生成逻辑
    aviation-data.js               由 assets/data 生成的浏览器资源
    aircraft-photos.js             飞机图片加载、缓存与绘制
    boarding-renderer.js          票面绘制入口
    boarding-domestic-renderer.js  国内及地区航司独立票面
    boarding-international-renderer.js 国际航司独立票面
    aviation-library.js            航司与飞机图鉴交互
  data/                           航司与机型来源目录（JSON，build:data 的输入）
  images/
    journey-landscape.svg         原创旅行场景插画
    rail/                         火车票底纹、二维码图样
      trains/                     火车票底图：9 张列车图片，按车型家族映射
    aircraft/
      art/                        页面使用的 21 款 AI 生成飞机图稿
      photos/                     21 款飞机实拍照片（来源参考与备用图）
      source-metadata.json        实拍照片的作者、许可与来源
    boarding-passes/              24 家航司票样参考（domestic/、international/）
docs/                             票样与照片来源说明
  verification/                   已提交的验证记录与总览图
scripts/
  build/                          数据构建：生成 aviation-data.js、机型文档、图稿编码
  check/                          语法检查与票样来源审计
  render/                         渲染票面预览、联系表与并排对照图
  research/                       下载飞机照片与登机牌来源候选
  test/                           JSDOM + Canvas 测试
```

以下内容只保留在本机，不纳入仓库：`node_modules/`（开发依赖）、`research/`（`research:boarding` 下载的搜索候选）、`checks/`（`render:*` 脚本输出的逐张票面、截图与联系表）以及 `tmp-gen/`（图稿原始 PNG）。

修改样式可从 `assets/css/studio.css` 开始；修改页面布局、交互或票面逻辑时，分别查看对应脚本。

## 部署

站点通过 GitHub Pages 发布，来源为 `main` 分支根目录；仓库根目录的 `.nojekyll` 用于跳过 Jekyll 处理。推送到 `main` 后 GitHub 会自动重新发布，通常在一两分钟内生效，可在仓库 Settings → Pages 查看构建状态。

页面内所有本地资源均使用相对路径，因此既可以部署在 `deephy-lab.github.io/JourneyKeeps/` 这样的子路径下，也可以放在任意静态托管或本机服务中。

## 开发与验证

日常启动不需要安装第三方包。运行开发检查时建议使用 Node.js 22 或 24，并安装开发依赖：

```sh
npm ci
npm run build:data
npm run check
npm test
npm run render:aviation
npm run render:references
npm run render:comparisons
npm run research:boarding
npm run audit:boarding
```

飞机图稿的生成流程：用生图工具把 PNG 原图写入 `tmp-gen/aircraft/`，执行 `node scripts/build/encode-generated-images.cjs` 重编码为 JPEG，再执行 `node scripts/build/apply-generated-aircraft-art.cjs` 把图片尺寸、飞机位置和提示词写入 `aircraft-models.json` 的 `art` 字段，最后 `npm run build:data`。`tmp-gen/` 为中间目录，编码后可删除。

修改 `assets/data/*.json` 后执行 `build:data`，更新浏览器实际读取的目录。`research:boarding` 下载搜索候选并保留来源页，不会自动把候选升级为主样本；`audit:boarding` 检查 24 份已选来源与本地图片；`render:comparisons` 生成真实参考图和当前模板的并排验收图。`npm test` 使用 JSDOM 与原生 Canvas 检查图像加载、票面生成、筛选、收藏、旧备份兼容和导出；不等同于系统打印验收。渲染脚本的预览输出到本地 `checks/` 目录（不纳入仓库），已提交的验证记录保存在 `docs/verification/`。

本次航空更新的检查记录见 [2026-10-01 验证说明](docs/verification/2026-10-01/verification.md)，[24 家模板总览](docs/verification/2026-10-01/boarding-templates.png) 与 [真实票样并排对照](docs/verification/2026-10-01/boarding-reference-vs-template.jpg) 可用于快速复核。以下为原 v2.0 的历史验收记录。

## 本次改版验证（2026-09-25）

- 四个业务脚本通过语法检查，可运行 `npm run check` 复查。
- 在浏览器实际检查桌面、900px 平板与 390px 手机布局，页面无横向溢出。
- 实际验证铁路/航空切换、旅行灵感填入、车型筛选、票面放大、空字段定位、JSON 无效数据拦截。
- 实际验证两类票夹的新增、原位修改、刷新恢复、删除撤销，以及搜索与日期排序。
- 实际下载铁路 PNG（1810 × 1140）和航空 PNG（1800 × 800），并验证 JSON 备份下载后重新导入。验收生成的文件保存在 `checks/exports/`；临时收藏数据已清理。
- 引擎隔离验证覆盖 100 张容量限制、满额编辑、日期/票价/机场代码校验、数据副本、草稿恢复及损坏记录处理。
- OCR 识别准确率、系统文件夹选择与打印 PDF 尚未进行完整实测；这些流程已补充错误处理，仍需在实际使用的浏览器中核对。
