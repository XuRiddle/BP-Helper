# 模式、地图与阵容资料核查

核查日：2026-10-11，Asia/Shanghai。目录版本`global-directory-2026-10-11.1`。本文保留第一轮目录扩充时的12位英雄/手填地形和名单核查记录。当前知识已升级为`global-reference-2026-10-11.4`、引擎`0.4.0`，140张地图内置分析、107位参考英雄及文斯预告单列，详见[map-knowledge-research.md](map-knowledge-research.md)。下列旧名单不代表当前推荐。

## 两服范围

用户提供国服第55赛季。该信息登记为 user-reported，不是独立核验的客户端补丁、地图轮换或英雄数值；没有把国际服数据写进国服目录。国服官方入口 [bs.qq.com](https://bs.qq.com/) 与 [客户端链接入口](https://link.brawlstars.cn/cn) 本次未提供能独立核验完整现役地图的公开目录。BrawlBox v2 公开首页主要提供玩家/战队工具，没有找到可直接核验的国服地图轮换目录；未提交玩家编号或查询私人资料。

国际服 [官方商店](https://play.google.com/store/apps/details?id=com.supercell.brawlstars&hl=en) 更新说明是 UPDATE 69（9–10月内容周期），列出 Cosmo、Vince 等内容；商店页面显示更新日10月2日。 [官方新闻列表](https://supercell.com/en/games/brawlstars/blog/) 最近可见的更新公告为 [August 2026](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/)，页面发布日期9月1日，已追加9月16日平衡修订。它是发布公告，不能证明用户客户端当前小版本，也不能仅按赛季号推算两服差距。新增英雄仅登记更新摘要，未擅自加入已有12位英雄的规则评分池。

## 目录覆盖与状态

依据 [BrawlAPI 文档](https://brawlapi.com/) 的公开静态接口：`https://api.brawlapi.com/v1/gamemodes`、`/v1/maps`、`/v1/events`。另对照 [Brawlify 中文地图目录](https://brawlify.com/zh-cn/maps) 的公开页面名称与关联。

| 项目 | 实测范围与发布处理 |
| --- | --- |
| 模式接口 | 70条，含历史/停用模式。API地图引用4个接口未列出的模式；网页再补2个模式，共登记76个模式 ID；46个模式有API未停用地图，加3个网页独有模式，共49个模式有地图条目。 |
| 地图接口 | 1300条；其中462条 `disabled=false`，全部进入来源未停用目录。停用的历史地图不作为现役候选发布。 |
| 中文网页独有地图 | 6条，API地图接口未收录：4个 Super Hockey 条目、Swarm1、LargeShowdown1；单独标记 directory-only、布局版本未知。不能自动认为已经开放。 |
| 网页与 API 的差异 | Super Hockey 模式接口还标为停用，但网页有地图；两个状态分别保留，不用网页覆盖接口标记。另一些模式未出现在模式接口，关系取自地图或网页，状态保留未知。 |
| 公开活动列表 | active/upcoming 为空，地图没有有效最近开放/统计更新时间。API未停用标记无法证明今日轮换。 |
| 普通3v3规则 | 宝石28、足球28、金库19、赏金16、热区20、淘汰赛29，共140张来源未停用地图。其他人数、活动、PvE模式暂不套用普通3v3评分。 |

本次“全部”指这些来源快照里完整的未停用目录加网页差异条目，**不是已经完成两服客户端全量现役轮换核验**。游戏可能按奖杯、排位、自由模式、活动等设置不同地图池；当前没有把这些池混为实时活动。

地图以 ID 保存与匹配。Hard Rock Mine 的15000007和15001319都在未停用目录，15000780被来源标为停用。BrawlStats的同名15000780统计页不能直接赋给15000007或15001319。同名不代表布局相同，来源布局版本也不等于客户端补丁号。

## 新地图怎样生成建议

保留此前6张经典图的原创粗粒度布局参考；其他134张只核对名称、模式、ID与来源状态，没有未经查看就填写地形标签。中/中/中是表单占位，不是来源事实。引擎要求玩家显式提交地形且确认后才能生成组合，确认按地图保存，换地图/模式会重置。来源 Evidence 仅证明目录关系，地形属于玩家本局输入。

六个模式分别设置原创目标权重、职责和打法，不再把未知模式落到金库规则。结果仍是12位英雄的启发式组合，未提供完整装备、对手克制、技能差异或实战有效性证明。日期、来源、唯一英雄、固定名单及服务器硬约束继续保留；旧知识版本的本地英雄池/熟练度/固定名单作明确兼容迁移。

## 地图阵容研究

人工核对下列9个 [Brawl Time Ninja](https://brawltime.ninja/) 公开地图页面；每页只记录一个三人名单事实与原始链接，不复制排名表或数值统计。

| 模式 | 地图与原始资料 | 记录的名单例子 |
| --- | --- | --- |
| 宝石 | [Hard Rock Mine](https://brawltime.ninja/tier-list/mode/gem-grab/map/Hard-Rock-Mine) | Gus / Rico / Shade |
| 宝石 | [Crystal Arcade](https://brawltime.ninja/tier-list/mode/gem-grab/map/Crystal-Arcade) | Amber / Gus / Shade |
| 足球 | [Sneaky Fields](https://brawltime.ninja/tier-list/mode/brawl-ball/map/Sneaky-Fields) | Bibi / Bull / Rico |
| 足球 | [Super Beach](https://brawltime.ninja/tier-list/mode/brawl-ball/map/Super-Beach) | Bibi / Edgar / Griff |
| 金库 | [Safe Zone](https://brawltime.ninja/tier-list/mode/heist/map/Safe-Zone) | Brock / Colt / Jessie |
| 金库 | [Hot Potato](https://brawltime.ninja/tier-list/mode/heist/map/Hot-Potato) | Colt / Jessie / Rico |
| 赏金 | [Shooting Star](https://brawltime.ninja/tier-list/mode/bounty/map/Shooting-Star) | Brock / Colt / Piper |
| 热区 | [Ring of Fire](https://brawltime.ninja/tier-list/mode/hot-zone/map/Ring-of-Fire) | Bo / Emz / Tick |
| 淘汰赛 | [Goldarm Gulch](https://brawltime.ninja/tier-list/mode/knockout/map/Goldarm-Gulch) | Brock / Piper / Rico |

这些是核查时页面出现的名单例子，未宣称榜首或最佳阵容；页面会变化。部分页面还有重复同一英雄的活动组合，这些未进入普通3v3例子。按名字关联页面只用于外部参考，不用于给某个布局 ID 绑定统计。可核验英雄在用户点击后加入可用池并固定试算；外部榜单不参与原创权重。

该站三人榜列的是 Wins Recorded。只有胜场没有总场次不能算胜率；整体地图样本也不是每套三人阵容的分母。站点英雄率是经 Bayesian Average 调整的胜率，且样本来自访客，存在选择偏差。未明确三人总场次、统计窗、补丁、地图布局和装备前提，本项目没有把这些名单称为“高胜率阵容”。

另外核查 [BrawlStats](https://brawlstats.net/about)：它说明数据来自官方API、自有采集；地图页有英雄率与双人搭配率，双人率不能当三人阵容率，本次没有转载。 [Brawl Time（不同站点）条款](https://brawltime.com/terms) 限制自动采集及未经许可的服务内容复制，因此未抓取或导入其排名资料。BrawlAPI当前地图详情的 stats/teamStats 为空，也不能作为胜率后备来源。

后续统计进入项目之前，需要对应展示/保存用途许可，以及独立服别、精确地图ID、模式/人数、补丁/时间窗、实际对局数、胜负/平局处理、样本来源与去重口径。资料发现和来源查阅不能替代这些条件。

## 用途与离线重建

本次应用户要求扩大基本目录，发布字段限定为名称、ID、关联、来源布局版本与来源状态。没有发布API原始响应、教程、来源地图图片/图标、游戏CSV、数值统计表、视频转录或 AI 训练集。这里的有限事实使用是本项目对本轮发布范围的判断，**不是获得了 Brawlify 或 Ninja 整库转载、采集或 AI 用途许可，也不是法律意见**。作者经验继续执行 knowledge-governance.md 的书面授权流程。

原始核查输入仅在忽略目录 `.local/research/` 本地保留。`scripts/build-game-catalog.mjs` 是离线发布步骤，不联网、不定时抓取；读取已核查的 `v1-maps.json`、`v1-gamemodes.json`、`v1-events.json` 与 `zh-maps.html`。在已配置 Node 的项目终端运行：

```powershell
node scripts/build-game-catalog.mjs
pnpm check
```

输出为 `packages/domain/src/data/global-map-catalog.json`，保留每个输入的 SHA-256；原始输入不纳入 Git。新机器只有发布快照也能静态运行，但不能从快照还原网页或原始响应。后续刷新需重新只读核查公开来源、修改核查日期/版本并审查差异，再离线生成；不是自动认证当前版本。若目录页面结构改变或有重复ID，发布脚本停止，不能静默补缺。新统计接入与国服目录仍需独立核查与相应用途许可。
