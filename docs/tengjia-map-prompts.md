# 藤甲城 2.5D 古风手绘地图考据、空间规划与 AI 生图提示词全套

> 本文档对照本地《神魂至尊》（八异，4,861 章）全文 TXT，核验了 7 张参考底图中的全部地名与势力，修正了错别字与虚构标注，并按“上北下南、左西右东”与单图 **8–15 个中文标注** 规则产出 **1 张全景总图 + 4 张一致性区域详图** 的高精度英文生图提示词。

---

## 一、7 张参考图原著考据纠错表（`Ch.1–225` 全文实测）

| 参考图原标注 | 原文出现次数（前 225 章） | 核验结论 | 修正后标准地名 |
| :--- | :---: | :--- | :--- |
| `巨石广场` | `0` | 虚构/误写 | **`神石广场`**（`31` 次，Ch.50+ 坊市之争举办地） |
| `草木大师偏房` | `0` | 错别字 | **`仓木大师偏房`**（`380` 次，三品奥术师） |
| `蓝魋阁`（图内错字） | `0` | 字体误渲染 | **`蓝魅阁`**（`6` 次） |
| `潜龙阁（阜文居所）` | `0` | 错别字 | **`卓文`**（且潜龙阁为外院大阁，卓文开局居**破旧阁楼**） |
| `青溪河` | `0` | 原文无此河名 | 删去自创水名，仅作护城河/溪流景观 |
| `寒冰池洞穴` / `百丈寒雾悬崖` | `0` | 原文无此地点 | 替换为 **`血煞岩`**（`19` 次）与 **`天煞冥眼`**（`149` 次） |
| `边缘佣兵小镇` | `0` | 虚构 | 替换为 **`佣兵联盟营地`**（`61` 次）与 **`流炎佣兵团`**（`59` 次） |
| `刑罚堂` / `黑甲卫` / `重犯死牢` | `0` | 前期未出现 | 城主府详图移除无据机构，改为议事大殿/府卫演武场/城主书房 |
| `陈家` 与 `柳家` | 陈 `111` / 柳 `235` | **两者皆真实存在** | 初期三大家族为 **卓/王/陈**，后续剧情冲突亦有 **柳家**，总图可并列示意 |
| `万宝阁` / `交易会所` | 万宝 `14` / 会所 `44` | **两者皆真实存在** | 万宝阁是交易会所的标志性建筑，主人即仓木大师 |
| `土地庙` / `化龙池` / `龙家` | `3` / `18` / `45` | **全部真实存在（Ch.40）** | 保留卓家后山破败土地庙与地下化龙池（注明**龙家遗脉**） |
| `思过阁` / `地下黑牢` / `水井` / `厨房` | `2` / `5` / `1` / `2` | **全部真实存在** | 纳入卓家府邸详图 |
| `城主府`位置 | — | 原著明确“位于正门所在处” | 由参考图的正北高台**校正回南面正门内侧** |

---

## 二、总图：`藤甲城全景舆图`（14 个中文标注）

- **空间规划（上北下南、左西右东）**：
  - **中心**：`神石广场`、`交易会所`、`万宝阁`
  - **北（上）**：`城郊荒地`、`通往幕秦郡`
  - **东（右）**：`卓家府邸`、`后山土地庙`、`化龙池`
  - **西（左）**：`王家府邸`、`陈家府邸`、`柳家别院`
  - **南（下）**：`城主府`（依原文紧贴正门）、`藤甲城正门`、东南远景 `湮灭森林`（`血煞岩` 可在森林详图中展开，或保留为第 14 标注）

### 绘图提示词（直接复制使用）

```text
A flat, front-facing, full-bleed 2.5D isometric bird's-eye view map in traditional Chinese parchment hand-drawn art style, warm beige aged paper texture, delicate ink linework and soft watercolor wash, ornate classical border, a vintage compass rose in the top left corner, and a decorative ribbon title banner at the top center reading '藤甲城全景舆图'.

Layout and landmarks:
- Center: a grand octagonal flagstone plaza with a glowing stone stele and dueling stage beside an ornate multi-story commercial pavilion and bustling market stalls, labeled '神石广场', '交易会所', '万宝阁'.
- North (Top): rammed-earth northern city walls overlooking rolling wilderness hills and a winding road leading toward the prefecture capital, labeled '城郊荒地', '通往幕秦郡'.
- East (Right): a large walled noble clan compound with inner halls, outer courtyard, martial training ground, and misty forested back-mountain peaks featuring a weathered small shrine and hidden dragon pool inset, labeled '卓家府邸', '后山土地庙', '化龙池'.
- West (Left): three rival noble walled mansions with courtyards and western market avenues, labeled '王家府邸', '陈家府邸', '柳家别院'.
- South (Bottom): the imposing main southern city gate with the heavily guarded City Lord's Palace directly inside the main gate, a moat crossed by an arched stone bridge, and dense misty wilderness forest extending to the southeast with dark crimson canyon boulders, labeled '城主府', '藤甲城正门', '湮灭森林'.

All Chinese labels are rendered in clean, legible traditional calligraphy inside small parchment plaques or banners. Crisp architectural details, rich miniature scenery, balanced composition, no legend box. Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```

---

## 三、一致性区域详图 1：`藤甲城·卓家府邸详图`（14 个中文标注）

- **参考图绑定**：以总图 + `pasted.png` 为风格参考。
- **中文标注清单（14 个）**：`破旧阁楼`、`厨房`、`演武场`、`觉魂碑`、`潜龙阁`、`凝香阁`、`卧龙阁`、`白莲阁`、`黑龙阁`、`蓝魅阁`、`功法阁`、`思过阁`、`地下黑牢`、`通往后山土地庙`。

```text
Maintaining the exact same 2.5D isometric parchment hand-drawn map art style, warm beige paper texture, ornate border, compass rose, ribbon title banner, and ink-and-watercolor aesthetic as the reference image:

A detailed bird's-eye view map of the walled Zhuo Clan Estate in Tengjia City, with North at the top, South at the bottom, West at the left, and East at the right. Top title banner reads '藤甲城·卓家府邸详图'.

Clearly depict and label these exact areas:
- Southwest outer courtyard corner with a humble weathered wooden attic cottage, small cooking kitchen hut, and stone well yard, labeled '破旧阁楼', '厨房'.
- South-center open flagstone martial training ground with wooden sparring platforms and a tall dark carved soul-awakening stele in the center, labeled '演武场', '觉魂碑'.
- West and northwest wing outer-clan side pavilions surrounded by willow and peach blossoms, labeled '潜龙阁', '凝香阁', '卧龙阁', '白莲阁'.
- North-center inner courtyard featuring grander glazed-tile halls and a lotus garden, with east-wing noble pavilions, labeled '黑龙阁', '蓝魅阁'.
- East wing featuring a three-story curved-eave scripture pagoda, secluded disciplinary pavilion, and iron-grated stone cellar dungeon entrance, labeled '功法阁', '思过阁', '地下黑牢'.
- Northeastern mountain gate and winding stone path leading up into misty back-mountain cliffs, labeled '通往后山土地庙'.

Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```

---

## 四、一致性区域详图 2：`藤甲城·坊市与神石广场详图`（11 个中文标注）

- **参考图绑定**：以总图 + `pasted_4.png` 为风格参考。
- **中文标注清单（11 个）**：`神石广场`、`坊市之争擂台`、`城主府观台`、`王家观台`、`卓家观台`、`陈家观台`、`交易会所`、`万宝阁`、`仓木大师偏房`、`卓家坊市`、`流炎佣兵团摊位`。

```text
Maintaining the exact same 2.5D isometric parchment hand-drawn map art style, warm beige paper texture, ornate border, compass rose, ribbon title banner, and ink-and-watercolor aesthetic as the reference image:

A detailed bird's-eye view map of the central bustling market district and grand octagonal Shenshi Plaza in Tengjia City. Top title banner reads '藤甲城·坊市与神石广场详图'.

Clearly depict and label these exact areas:
- West-center grand octagonal flagstone plaza packed with miniature spectators around a raised stone dueling stage with flaming braziers, labeled '神石广场', '坊市之争擂台'.
- Four elevated viewing pavilions flanking the plaza at the north, west, east, and south sides, labeled '城主府观台', '王家观台', '卓家观台', '陈家观台'.
- East side luxury commercial district anchored by an ornate five-story octagonal treasure pagoda, grand timber trading hall, and quiet herb-and-arcane courtyard house, labeled '万宝阁', '交易会所', '仓木大师偏房'.
- Southeastern open-air market streets with colorful cloth awnings, wooden carts, and mercenary weapon stalls flying red banners, labeled '卓家坊市', '流炎佣兵团摊位'.

Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```

---

## 五、一致性区域详图 3：`卓家后山·化龙池详图`（8 个中文标注 · 剖面秘境）

- **参考图绑定**：以总图 + `pasted_2.png` 为风格参考。
- **中文标注清单（8 个）**：`破败土地庙`、`塑像密道入口`、`幽深通道`、`地下巨台`、`百丈巨龙石像`、`龙家遗脉`、`化龙池`、`通往卓家`。

```text
Maintaining the exact same 2.5D isometric parchment hand-drawn map art style, warm beige paper texture, ornate border, compass rose, ribbon title banner, and ink-and-watercolor aesthetic as the reference image:

A detailed cutaway map of the secret back-mountain cavern beneath Zhuo Clan's rear ridge in Tengjia City. Top title banner reads '卓家后山·化龙池详图'.

Clearly depict and label these exact areas:
- Upper-left misty rocky hilltop with a crumbling mossy shrine building and a hidden stone stairway opening behind its statue, labeled '破败土地庙', '塑像密道入口'.
- Lower-left winding stone path descending from the clan estate into a torch-lit underground staircase tunnel, labeled '通往卓家', '幽深通道'.
- Right-center vast subterranean cavern housing a grand carved stone platform, a colossal coiled stone dragon statue, an ancient ancestral altar hall, and a small glowing golden-water Dragon Transformation Pool, labeled '地下巨台', '百丈巨龙石像', '龙家遗脉', '化龙池'.

Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```

---

## 六、一致性区域详图 4：`藤甲城郊与湮灭森林详图`（10 个中文标注）

- **参考图绑定**：以总图 + `pasted_6.png` 为风格参考。
- **中文标注清单（10 个）**：`藤甲城西门`、`城郊荒地`、`通往幕秦郡`、`佣兵联盟营地`、`流炎佣兵团`、`湮灭森林外围`、`血煞岩`、`湮灭森林内围`、`天煞冥眼`、`远古洞府`。

```text
Maintaining the exact same 2.5D isometric parchment hand-drawn map art style, warm beige paper texture, ornate border, compass rose, ribbon title banner, and ink-and-watercolor aesthetic as the reference image:

A detailed bird's-eye view map of the outskirts west of Tengjia City extending into the dangerous Annihilation Forest. Top title banner reads '城郊与湮灭森林详图'.

Clearly depict and label these exact areas:
- Upper-left corner showing the weathered outer stone wall and west gate of Tengjia City with a desert road branching north toward the prefecture capital, labeled '藤甲城西门', '城郊荒地', '通往幕秦郡'.
- West-center timber-palisaded mercenary encampment tents and campfire banners beside the forest edge, labeled '佣兵联盟营地', '流炎佣兵团'.
- Center lush misty outer woodland transitioning into a jagged crimson-red boulder valley marking the boundary between outer and inner woods, labeled '湮灭森林外围', '血煞岩'.
- East dense dark misty ancient forest rising toward craggy cliffs holding a swirling dark-violet abyssal vortex beside ruined stone gates of an ancient cultivator cavern, labeled '湮灭森林内围', '天煞冥眼', '远古洞府'.

Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```

---

## 七、城主府详图（8 个中文标注 · 校对版）

- **说明**：原参考图 `pasted_3.png` 中的 `刑罚堂 / 黑甲卫营 / 重犯死牢` 在前 225 章未出现，因此仅保留原文有据可依的核心区域 + 合理游戏功能留白。

```text
Maintaining the exact same 2.5D isometric parchment hand-drawn map art style, warm beige paper texture, ornate border, compass rose, ribbon title banner, and ink-and-watercolor aesthetic as the reference image:

A detailed bird's-eye view map of the City Lord's Palace directly inside the main southern gate of Tengjia City. Top title banner reads '藤甲城·城主府详图'.

Clearly depict and label these exact areas:
- South front entrance guarded by stone lions, tall banners, and arched gate walls, labeled '城主府正门'.
- Center raised stone courtyard with bronze cauldrons leading up to a stately golden-roofed main audience hall, labeled '议事大殿'.
- West wing open guard training courtyard with weapon racks and sparring dummies, labeled '府卫演武场'.
- East wing tranquil bamboo courtyard housing the City Lord's study and guest pavilion, labeled '城主书房', '客卿院'.
- North rear elevated garden with lotus pond, rockery hills, and inner residence pavilions leading toward Shenshi Plaza, labeled '后院阁楼', '后山假山', '通往神石广场'.

Render only the text listed above. Do not add any other words, names, dates, times, locations, contact details, or placeholder fields.
```
