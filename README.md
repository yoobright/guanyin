# 独乐寺观音阁 · 三维图录

![全阁](preview.png)

本图录以天津蓟州独乐寺观音阁的现存外观为对象。辽统和二年（984）是重建年代。匾额、装修、平座、角柱与屋面饰件参考今天的面貌，图录保留了后世修缮的可见影响。

## 斗栱与柱子

打开「斗栱」，从上檐柱头沿着栌斗向外看。斗耳之间留出槽口，栱端分段卷杀，上檐昂嘴向下斜出。转到东南角，可以看见两个方向的栱与斜出的角华栱相接。打开「分层」中的「素模」，能看清斗腰与卷头的轮廓。

「檐柱」显示墙间圆柱的收分和柱头露木，「柱础」对准门侧的低石础，「撑柱」则展示檐角独立细柱的削棱和顶部收折。点「实景」可查上檐铺作、下檐与柱、门侧柱脚、檐角撑柱四张局部照片。上檐近照用于提取斗面残蓝和栱端残彩，另外两张南面照片提供了四条朱漆样本。同类构件共用取样，未按每根柱子逐一定位漆面破损。

[五组同机位对照](joinery.png) · [原照、裁片坐标与改编范围](assets/field/README.md)

![斗栱与柱子同机位对照](joinery.png)

## 匾额与角兽

从「匾额」选择「觀音之閣」「具足圓成」或「普門香界」。从「角兽」选择南面两端的上、下檐或套兽。选好部位再打开「实景」，会直接显示相应的摄影图版。打开「分层」中的「素模」，可单独核对兽列的姿态、残损和透空。

[同机位修订对照](comparison.png) · [实拍取样与贴图许可](assets/field/README.md) · [16 张照片索引](assets/field/survey/README.md) · [87 处观察窗口](assets/field/survey/samples.csv)

![匾额与角兽同机位对照](comparison.png)

三块匾均使用原照片中的笔迹和印记。上匾的护板和卷边按轮廓建模，底匾的蓝地、雕框按照片校正透视。香炉顶遮住的下沿由同一块匾的斜拍图补齐。内匾悬在南门后的内槽，选择该机位将自动局部剖切。匾额厚度、支撑和字口深度依照片估算。

南面角兽以 2020 年的状态为参照。东南上檐可见四只蹲兽，西南上檐可见三只和一处残件。东南下檐可见两只和一处残件，西南下檐可见三只。另行建模的还有檐端人像、大兽与骑人、角梁套兽。不同年份的照片里，东南上檐大兽背上的人像清晰程度有别，模型采用 2020 年可辨的形态。照片中有些兽像仅数十像素高，躯干厚度、眼鼻、背面及遮挡处的纹样按轮廓推拟，北面两角借用南面的形态。实拍投影覆盖表面可见颜色，纹理锐度受原片限制。

## 观看

打开随附的单文件 HTML，或将本项目中的 `public/` 作为静态网站根目录。浏览器需要支持 WebGL 2 与 WebAssembly。独立的完整模型保存在仓库根目录的 `独乐寺观音阁.glb`。全阁、实景、对照图与字体都由本地资源提供，点击外部文献时才会访问其他网站。

在项目目录运行下面的命令即可启动本地静态站点，浏览器访问 [localhost:3000](http://127.0.0.1:3000/)。

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory public
```

| 入口 | 可以观察的部位 |
| --- | --- |
| 全阁 | 拖动环看，滚轮缩放，右键平移。触屏用单指转动、双指缩放或平移 |
| [立面](http://127.0.0.1:3000/#front) | 南、东、北、西四个正投影视角 |
| [半剖](http://127.0.0.1:3000/#section) | 正剖、斜剖、空井俯视。剖切不截断主像 |
| [斗栱](http://127.0.0.1:3000/#joint) | 上檐柱头、东南转角、下檐铺作、平座、[檐柱](http://127.0.0.1:3000/#pillar)、[柱础](http://127.0.0.1:3000/#foot)、[撑柱](http://127.0.0.1:3000/#post) |
| [匾额](http://127.0.0.1:3000/#plaque) | 觀音之閣、具足圓成、普門香界、隔扇 |
| [屋顶](http://127.0.0.1:3000/#top) | 九脊、山花、鸱吻与风铎 |
| [角兽](http://127.0.0.1:3000/#beasts) | 东南和西南的上檐、下檐，另有[套兽近观](http://127.0.0.1:3000/#mask) |
| [观音](http://127.0.0.1:3000/#deity) | 连座全像、面部、莲座 |
| 实景 | 选择「南面对照」并拖动分界线，对照照片与模型同方向渲染图 |

「分层」可以切换八组构件、素模和半剖，拖动滑杆改变剖切位置和层间距离。日照根据方位、高度、云量计算直射光与环境光。建筑轴线北作为图示北向，光照不用于推算实地时刻。比例尺以相机的观察中心为基准。标注可直接跳转至相应机位。

## 模型依据与限度

| 项目 | 采用值或做法 | 依据与取舍 |
| --- | --- | --- |
| 形制 | 面阔五间，进深四间，外二内三，歇山顶。底层外槽 18 柱、内槽 10 柱 | [观音阁现场说明牌，EditQ 摄](https://commons.wikimedia.org/wiki/File:Avalokitesvara_Pavilion_1.jpg)记载两圈共 28 柱、通高 23 米，内外柱数按平面分列 |
| 底层柱网 | 面阔 20.23 米，进深 14.26 米。明间 4.75 米，次间各 4.35 米，梢间各 3.39 米 | [《文物》1981 年相关书摘](https://books.google.com/books?id=7teFyzEGj0UC&q=独乐寺观音阁+进深+14.26+米)、[《唐风建筑营造》](https://books.google.com/books?id=63kRAQAAMAAJ&q=独乐寺观音阁+3.39m+进深)。依据摘录分配轴距，未逐项核对原始测绘底图 |
| 台基与月台 | 台面高 0.90 米，主台 26.70 × 20.60 米。南月台 16.26 × 7.62 米，较主台低 0.10 米 | [《天津古代建筑》](https://books.google.com/books?id=QpUEAAAAMAAJ&q=独乐寺观音阁+月台+台基+20.60)、[Springer 词条](https://link.springer.com/rwe/10.1007/978-981-99-5009-6_10394)。台阶宽度、石材分缝按照片推拟 |
| 立面与铺作 | 下檐柱头四杪，上檐柱头双杪双下昂，平座与补间分别建模 | [《中国古代建筑史》第三卷](https://books.google.com/books?id=w7kyAQAAIAAJ&q=独乐寺观音阁+铺作+跳)。选取有代表性的形制，未逐一复原实物全部 24 种斗栱。出跳、铺作层高、梁架和隐蔽承托经过简化 |
| 主像 | 含莲座模型高度取 16.00 米，额上十面分层示意 | [Springer 词条](https://link.springer.com/rwe/10.1007/978-981-99-5009-6_10394)取约 16 米，[北方网](https://news.enorth.com.cn/system/2006/12/04/001479988.shtml)记 16.27 米。面貌、手势、衣带、背面和莲座据仰视照推拟 |
| 展示性处理 | 灰瓦、砖石和栱眼壁结合程序纹理与实体构件。三块匾额、角兽、瓦当、斗栱和柱身有实拍取样 | 楹联、胁侍、壁画、院落陈设从略。后檐、梯段、藻井与部分窗扇的形制是展示性推演 |

模型用于观察与讲解，不能作为施工、修缮或结构分析依据。可继续查阅梁思成《蓟县独乐寺观音阁山门考》，《中国营造学社汇刊》第三卷第二期，1932 年。

## 坐标、分层与验证

长度单位为米。原点位于建筑柱网中心的室外地坪，X 正向为建筑东，Y 正向为上，Z 正向为建筑南。底层 X 轴柱心为 ±2.375、±6.725、±10.115，Z 轴柱心为 0、±3.74、±7.13。内槽取前四条内侧 X 轴与三条内侧 Z 轴的外围交点。支撑檐角的细柱另计。

用正面和东南照片校正外轮廓与层间比例。模型外檐中线控制高约为 7.26 米和 15.80 米，平座面高约 11.24 米，均为照片推拟。GLB 包围盒顶面约为 23.11 米，包括脊饰。南面对照图由独立相机渲染，机位约为 (−0.195, 1.601, 34.093)，仰角约 14.63°，垂直视场角 54.8°。未对照片作透视变形或消除镜头畸变。广角畸变、月台前景遮挡与翼角起翘都会引入偏差。

完整 GLB 共有 8 组、32 个绘制单元、1,195,762 个三角面。Khronos glTF Validator 检查为 0 错误、0 警告。模型使用标准扩展 KHR_mesh_quantization 存储法线。材质含贴图、颜色和局部环境遮蔽，网页额外提供室内受光调节、实时阴影与裁切。GLB 不含网页的相机动画和背景。

## 网页加载

首屏只请求全阁模型、封面、字体和页面代码。打开实景后才取对应照片，切到南面对照才取滑动对比图。网页保留一份可旋转的全阁，按视角读入高精度局部。就绪后仅替换相应构件，保留当前图层、材质、光照和剖切。请求失败时可继续浏览，离开该部位再返回可重试。离线 HTML 内嵌全部资源，打开文件的成本与在线首屏不同。

| 模型包 | 压缩大小 | 三角面 | 加载时机 |
| --- | ---: | ---: | --- |
| `guanyin.glb.gz` | 5.17 MB | 718,990 | 进入图录 |
| `wood.glb.gz` | 2.28 MB | 251,720 | 斗栱、柱子等木构近景 |
| `boards.glb.gz` | 0.92 MB | 124,224 | 三匾近景 |
| `ornaments.glb.gz` | 1.61 MB | 255,896 | 角兽近景 |
| `statue.glb.gz` | 0.47 MB | 111,834 | 剖面、主像近景 |

网页模型用 `EXT_meshopt_compression` 压缩。坐标量化步长为 1/1280 米，UV 步长为 1/2048。全阁版对以上四组构件减面并使用较小贴图，近景包保留相应构件的完整三角面数和原贴图。切换会隐藏原有的简化部件，表中面数不可直接相加。用 `node src/web-model.mjs` 可从根目录 GLB 重新生成五个包。验证脚本先检查 glTF 结构，再逐项解压并检查索引、坐标边界、贴图、来源以及各层材质。`src/check-joinery.mjs` 另对 84 根柱与栌斗、32 个柱础及 8 根撑柱的几何接触进行检查。该检查用于发现模型错位，不验证真实榫卯和受力。

### 冷启动实测

同机在本地 HTTP 服务下使用 Chromium、SwiftShader 和 960 × 660 视口，模拟下行 10 Mbps、延迟 40 毫秒，禁用缓存，每次新开浏览器。计时从开始导航到提交首个全阁画面并启用交互。流量为该时刻之前完成的页面和资源响应体总量，1 MB 按 1,000,000 字节计算。真实速度受显卡、浏览器和网络影响。

| 版本 | 首屏响应体 | 三次计时（秒） | 中位数 |
| --- | ---: | --- | ---: |
| [上版](https://github.com/yoobright/guanyin/commit/233405f3431a2e5c28c3d124809d1ac19875d354) | 16.09 MB | 15.126、14.239、14.624 | 14.624 秒 |
| 本版 | 6.09 MB | 6.018、5.420、5.399 | 5.420 秒 |

在对应版本的静态服务运行期间，执行 `python3 src/benchmark.py http://127.0.0.1:3000/` 可重测。脚本会输出每次的首屏请求列表、响应体总量和用时。

## 工程

直接使用静态站点不需安装构建工具。编辑工程可用 Node.js 20 或更高版本。

```sh
npm ci
npm run build
npm run check
npm run offline
```

- `src/template.html`、`src/style.css`、`src/view.js`、`src/landscape.js` 为图录源码。构建命令把浏览器脚本、样式和模板打包到 `public/`。单文件命令在根目录生成可离线使用的 HTML。
- `src/model.mjs` 定义柱网、台基、门窗、匾额和各层。屋面、斗栱、柱子和立像分别见 `src/roofs.mjs`、`src/brackets.mjs`、`src/columns.mjs`、`src/statue.mjs`。斗栱纹理的朝向与分区见 `src/joint-uv.mjs`。`src/export.mjs` 在打包前对各层进行标高校正。修改建筑高度时可对照其中的 `course` 数组。主像不跟随分段标高校正。
- 原始程序纹理与网页朱印的字形轮廓已在 `assets/maps/`，无需额外下载。若需重制，运行 `python3 src/texture.py`，依赖 NumPy、SciPy、Pillow、fontTools 和 npm 安装的霞鹜文楷 TC。
- `src/plaques.mjs` 构造三匾与雕框。`src/figures.mjs`、`src/dragon.mjs`、`src/mask.mjs` 分别构造檐端人像和蹲兽、大兽与骑人、角梁套兽，`src/ornaments.mjs` 按屋面定位、调整脚底坡度并投影实拍颜色。
- `assets/field/` 包含七张摄影贴图和来源记录。重新建模可直接用现有贴图。可用 `node src/sources.mjs scratch/originals` 按索引逐张下载摄影素材并校验 SHA-256，已有原片的目录只补齐缺失项。若要重制贴图，解压摄影素材包或下载原片后依次运行 `node src/field.mjs 原片所在目录`、`node src/column-map.mjs 原片所在目录` 和 `node src/joint-map.mjs 原片所在目录`。也可按[取样说明](assets/field/README.md)从 Commons 下载六张所需原图。贴图生成程序仅读取原片，输出贴图和实景局部图版。
- 重新生成 GLB 时，先准备支持 OpenMP 的 C++ 编译器及 Embree 4 开发包。下列命令会更新根目录 GLB 和网页压缩模型。只预览结构时可用 `NOAO=1 npm run model` 跳过环境遮蔽烘焙。

```sh
mkdir -p scratch
g++ -O3 -fopenmp src/occlusion.cpp -lembree4 -o scratch/occlusion
SAMPLES=48 npm run model
npm run check
```

启动 3000 端口静态服务后，使用 Python Playwright 与 Chromium 运行 `python3 src/capture.py` 可刷新封面及对照图。随后重建单文件。浏览器测试脚本为 `python3 src/test.py` 和 `python3 src/test.py --offline --mobile`。后者关闭网络，在空白页中加载完整 HTML 内容。如本机允许通过文件路径访问，可附加 `--file` 验证本地文件入口。另用 `python3 src/test-loading.py` 覆盖服务器自动解压、近景失败与重试、浏览器缺少原生解压接口的情况。

## 来源及许可

版式、图录工具与观看方式参考 [yoobright/shijia](https://github.com/yoobright/shijia)。楼阁、塑像、界面及背景由本项目重新构建。照片、软件与字体许可见 [NOTICE.txt](public/NOTICE.txt)。

原始摄影、摄影裁片及改编贴图按各自的 Creative Commons 许可发布。另见[图版裁切、贴图改动与许可清单](assets/field/README.md)。GLB 的每张摄影贴图在 `images[].extras.sources` 中带有原片链接和作者信息。对照功能仅在浏览器中移动分界线，模型图独立渲染。

| 图版 | 摄影与原文件 | 许可 |
| --- | --- | --- |
| 南面对照、套兽 | [EditQ](https://commons.wikimedia.org/wiki/File:Avalokitesvara_Pavilion.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 南面全景、下匾、角兽、檐柱与撑柱 | [ScareCriterion12](https://commons.wikimedia.org/wiki/File:独乐寺观音阁2020.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 东南望阁 | [Xin](https://commons.wikimedia.org/wiki/File:Guanyin_Pavilion_of_Dule_Temple.JPG) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 上檐匾额、瓦当与斗栱 | [Patrick20242023](https://commons.wikimedia.org/wiki/File:独乐寺观音阁“观音之阁”匾.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 下匾斜面补片 | [EditQ](https://commons.wikimedia.org/wiki/File:独乐观音阁.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 内匾及门内近景 | [EditQ](https://commons.wikimedia.org/wiki/File:Avalokitesvara_Pavilion_2.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 东南两檐、陶塑、门柱与柱脚 | [Patrick20242023](https://commons.wikimedia.org/wiki/File:独乐寺辽代观音阁正面.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 十一面观音 | [Patrick20242023](https://commons.wikimedia.org/wiki/File:辽代十一面观音.jpg) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

其他造型参考包括 [Redpipe 的斜视照片](https://commons.wikimedia.org/wiki/File:独乐寺.jpg)、[Rolfmueller 的屋脊近景](https://commons.wikimedia.org/wiki/File:Dule_temple_roof_scape_2011_11.jpg) 与[观音像仰视照片](https://commons.wikimedia.org/wiki/File:Guanyin_-_panoramio.jpg)。
