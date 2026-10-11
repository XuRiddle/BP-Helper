# 排位 BP 参考助手

本机入口为 `http://localhost:5180/#ranked`，与“阵容推荐”并列。纯浏览器计算，不依赖业务 API、数据库或在线模型。规则版本 `ranked-2026-10-12.1`，分析引擎 `draft-0.1.0`；知识继续按两服分包。

## 操作

1. 选服务器和与本局一致的地图，可搜索中文名、英文名或 ID，查看俯视图与布局特点。
2. 选择本局流程。轮流 BP 选择谁先手与自己是我方第几位，自动标出全局第几手。可选择计划英雄，让禁用建议考虑保护它。
3. 填双方已知禁用，每方最多三位。同队禁用不重复，双方盲禁允许重叠；空位代表未知或未禁用，不能据此断言该英雄仍可选。
4. 进入选人。六手轮流规则为先手方一位、后手方两位、先手方两位、后手方末选。点击相应位置搜索并填写，或把建议填入当前位。对方这一手的建议帮助观察可能选择，不自动代替对方选人。
5. 修改早先一手会清除后续记录，避免保留依赖错误顺序的草稿；最近20步可撤销。换图、改先手或规则清空依赖选人，更换规则也清禁用。重开和返回禁用同样可撤销。

国服和国际服草稿按 `bp-helper:{region}-ranked-draft:v1` 独立保存，刷新后校验版本、地图、顺序和禁选合法性再恢复。撤销历史只在当前页面会话保留。原普通推荐页地图、固定队友和英雄池不被 BP 草稿覆盖。个人英雄池可选，仅限制本人的位置；队友和对手始终可登记完整参考库的英雄。临时满级试用英雄需玩家按客户端手动确认，不根据未获取的账号等级自动判断参赛资格。

## 规则与地图来源

2026-10-12 核查 [Supercell 当前排位说明](https://support.supercell.com/brawl-stars/en/articles/about-ranked-3.html)：青铜至黄金 BO1 / All Pick；钻石 BO1 / Ban + All Pick；神话及以上 BO3 / Ban + Turn Pick。同时选人提供独立槽位登记，不赋予真实先后手或自动推断未公开的对方英雄，允许双方出现相同英雄。国服使用独立参考身份，流程请按实际客户端选择；尚未宣称全段位实机核验。

[August 2026 公告](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/)只公布两个赛季的精选增补图名，不是完整当前排位池。国际服匹配 Spiraling Out、Beach Ball、In the Liminal，其中 Beach Ball 两个不同布局 ID 分别保留，Quick Travel 尚无内置对应。国服沿用已获用户授权的前一批版本参考，[June 2026 公告](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/)匹配 Rustic Arcade、Crystal Arcade、Spiraling Out、Beach Ball 及其同名布局。完整内置库仍可选140 / 134张地图，由玩家对照本局，不能把它们统称为今日排位地图。

## 条件分析

复用普通推荐引擎的单英雄地图适配，不修改其三人组合排序。再添加角色互补、对已选敌人的条件优势和反向压力、自报熟练度，以及未来可用回应中已识别的风险。已知至少两位对手时，双方条件对抗项权重从1提高到2；这是公开的原创启发式权重。熟练度只用于本人选位；前几手保守考虑后续反制，末选不虚构对方还有下一手。远程撤退位移不直接当作刺客切入；近身刺客对无基础位移的远程位仅在掩护、射线、弹药及保护空窗等条件下登记有限压力。

基础关系来自已审核的相对射程、隔墙、位移、穿透、召唤、近身投射、拆墙和弹射能力，逐条说明墙面保留、路线可达、弹药或技能就绪等条件。少量英雄补充机制核对来自官方公告：[柯莱特百分比伤害](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-february-2026/)、[格尔对近身进攻的能力说明](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-june-2026/)、[科斯莫需装备妙具的移动封锁](https://supercell.com/en/games/brawlstars/blog/release-notes/release-notes-august-2026/)。权重由项目自行编写；原始数值不当作两服当前技能数值，国服仍是参考假设。来源追溯包括被分析的双方英雄和回应英雄，未导入攻略文章或视频文案。

对方回应最多展示三个单英雄情景，不估计实际选择概率，不模拟完整多手 minimax，不称为胜率。未识别的关系不代表没有克制。完整等级、装备、Buffies、替代形态、冷却、配合及当前 Meta 仍未完整建模。禁用计划是输入假设，不是已锁定英雄。参见 [recommendation-status.md](recommendation-status.md) 的验证记录。
