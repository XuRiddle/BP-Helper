# BP Helper

面向国服与国际服的荒野乱斗 BP 助手。当前交付包含**11个普通推荐模式（3v3、5v5和个人车轮擂台）与并列的排位 BP 助手**，运行在已建立的 React、可选 API、PostgreSQL 和 Docker 环境上。无需登录或在线 LLM，即可按模式、地图、可用英雄、固定英雄和自报熟练度查看组合、分工或出场顺序、风险与来源；排位页增加禁用、先后手与双方逐位选人，以及有限条件反制与回应分析。

技术方向来自本项目聊天【Core · 设计思路】：网页优先，浏览器中完成可解释推荐；首版免登录，本地英雄档案；两服规则和知识按版本分开维护。总体设计和本阶段边界见 [docs/architecture.md](docs/architecture.md)。

**国服参考版已可用。** 选择“国服”即可使用11个模式、185张内置分析地图、107位参考英雄、固定英雄与自动补位；候选目录登记75个来源模式ID及434张地图。按用户指定，缺少独立资料的内容参考国际服前一批内容，已知国服公告优先，最新国际服新增地图暂缓。两服分别保存英雄池、熟练度、地图与固定英雄，刷新保留服务器。布局与基础能力仍来自明确标注的国际服资料，未还原上一版数值或证明国服当前完整轮换；规则分不是胜率。范围、假设与来源见 [docs/china-reference.md](docs/china-reference.md)。

## 使用普通模式推荐

打开本地前端，点击带游戏图标的模式卡片，通过“换张地图”搜索中文名、英文名或 ID；地图缩略图可打开俯视图并放大。国际服194张参考地图内置布局特征、战术提示与组合方向，选图直接生成参考。高级选项可调整粗地形。英雄池支持中文/英文/ID搜索、定位筛选和分批显示；点头像切换可用状态。3v3最多固定三位，5v5最多固定五位，切回三位赛制保留前三位固定及原英雄池；车轮擂台按个人三位依次出场，支持固定和前移/后移。固定未选英雄会同时加入可用池，取消可用也会取消固定。三位组合全量评估，五位在缺少至少三位且大池时保留综合前18及每定位前2位后枚举，明确展示搜索范围。旧版设置与BP草稿校验迁移，不重置英雄池。范围及复现见 [docs/extended-modes.md](docs/extended-modes.md)。

界面采用蓝底、黄色操作按钮、各模式主题色和卡通轮廓，保留中文优先与两服独立。本地提供462张地图底图、70张有 API 身份的模式图标、107张英雄头像，共639个原始 PNG，约22.76 MiB；图片数量与推荐英雄数量不是同一口径。科斯莫和文斯的头像来源暂缺，显示明确提示，巴斯光年历史头像不代表可选。地图按国际服 ID 展示，支持图库选择与放大；6个仅网页收录的待核验地图条目不猜测底图。素材许可、哈希与重建方式见 [docs/ui-assets.md](docs/ui-assets.md)，实际界面验收见 [design-qa.md](design-qa.md)。

| 国际服基础参考模式 | 本轮未停用目录中的地图数 |
| --- | --- |
| 宝石争霸 / Gem Grab | 28 |
| 乱斗足球 / Brawl Ball | 28 |
| 金库攻防 / Heist | 19 |
| 赏金猎人 / Bounty | 16 |
| 热区争夺 / Hot Zone | 20 |
| 乱斗淘汰赛 / Knockout | 29 |
| 乱斗冰球 / Brawl Hockey（3v3） | 15 |
| 积分争夺赛 / Wipeout（3v3） | 12 |
| 5V5乱斗足球 | 7 |
| 5V5乱斗淘汰赛 | 8 |
| 车轮擂台赛 / Duels（个人三英雄） | 12 |

“模式与地图”页面登记76个来源模式 ID（含历史和待核验模式），收录462张 API 标为未停用的地图及6个仅网页出现的待核验条目；全部468个地图条目保留中文显示名、英文原名、模式、ID与来源状态，支持搜索、筛选和分页。194张地图可以进入11个模式试算。未停用标记不能证明今日开放；其他未接入玩法只供目录浏览。9个已核查地图资料页各保留一个外部三人名单例子和原页链接；仅在原三人模式展示，例子不参与评分，也不标为高胜率。

英雄目录扩充为109条：107位进入国际服参考池，文斯（Vince）有官方预告但具体开放状态待核验，巴斯光年为已下线限时英雄；后两者单列并排除普通推荐。保留接口发布/停用标记及项目复核决定，避免将预载误认成已开放。基础能力包括主攻击相对距离、距离伤害增减方向、投掷、弹射、穿透、基础召唤、位移和走水；尚未完整模拟所有形态、装备和强化。

**这是可复现的启发式参考，尚无实战效果验证。** 不提供实测三人胜率、Meta 强度、完整装备评分或克制表。地图特征来自2026-10-03生成的布局字段，2026-10-11核查；未知机关明确标出，静态几何不能证明实战效果或今日开放。知识2026-11-10起须复核，相关更新应提前复核。已核对国际服 UPDATE 69 公告及9月16日修订，当前客户端小版本与实时赛季仍待确认。国服第55赛季由用户提供，腾讯官方入驻TapTap渠道登记69.114.1、9月28日更新；已补充独立公告资料，完整地图轮换与平衡仍待核验。缺少账号API不是地图知识缺口的全部原因。

页面“资料与许可”展示当前来源与使用范围。完整流程见 [docs/knowledge-governance.md](docs/knowledge-governance.md)，其中包含许可台账、草稿、提炼提示词和授权询问模板。只发布限定目录事实、派生特征、少量阵容名单与原创规则；UI 图片按 Brawlify CDN 的公开说明及 Supercell 玩家内容条款另行使用。没有取得攻略作者或第三方统计整库授权，没有导入长文、转录或数值统计表。目录来源见 [docs/map-catalog-research.md](docs/map-catalog-research.md)，特征算法、英雄状态判断及离线重建见 [docs/map-knowledge-research.md](docs/map-knowledge-research.md)。

## 使用排位 BP

点击“排位 BP”或打开 `http://localhost:5180/#ranked`。选择本局地图、分段流程、先手方与个人选位，填写双方禁用，再按六手顺序登记选人。候选随对手与队友变化，提供成立条件、反向压力、可用回应与来源；前几手考虑被反制风险，末选更针对已知阵容。可设置计划英雄获取保护性禁用建议。自己的英雄池限制可选，仅用于本人位置，队友和对手可登记完整107位参考英雄；等级及临时试用资格仍需手动核对。两服独立自动保存草稿，刷新恢复，最近20步可撤销，早先选人改变会清除后续依赖记录。

2026-10-12核查国际服现行官方说明：神话及以上轮流选人；钻石禁用后同时选人；青铜至黄金无禁用同时选人，页面分别处理。国服提供独立参考，按实际客户端选择规则。公告精选仅为已核对公告增补的匹配布局，完整当前排位池尚待核验；完整内置库仍能对照本局选图。匹配分和回应是条件推断，不代表胜率、当前 Meta 或真实选择概率。流程、来源及边界见 [docs/ranked-assistant.md](docs/ranked-assistant.md)。


## 下一阶段与语言

下一阶段以**逐条替换国服参考假设、同时维护国际服目录与公告**为优先：核验国服第55赛季布局与技能差异，完善普通推荐页的“我的英雄池 + 已选队友 → 我来补位”和地图/体系说明，再进行场景评审。普通推荐页固定英雄仍属于整队共同候选池；排位页已区分本人池限制与队友/对手记录。具体顺序、用户需要提供的资料和中文 MVP 验收见 [docs/product-roadmap.md](docs/product-roadmap.md)。

玩家档案采用“手动先可用、自动导入可选”：先填写英雄等级、装备和熟练度；接口字段及两服覆盖核验后再接入公开资料与统计。接口不可用不影响手动推荐。当前未实测玩家数据、胜率或累计场次；数据来源与个性化统计边界见 [docs/player-profile.md](docs/player-profile.md)。

国服数据获取已找到 BrawlBox v2 这一候选及其 B 站发布说明，尚未取得正式接口规范、许可或国服返回值验证；同时核查了 Brawlify 的公开统计说明。具体证据、可借鉴机制和未验证范围见 [docs/data-access-research.md](docs/data-access-research.md)。

网站先完成中文版，主流程稳定后再加入语言选择与英文版，最低目标为中文、英文两种 UI，其他语言随后扩展。目前英雄和地图用已核对的中文显示名，英文原名辅助识别；界面语言与游戏服务器独立，中文名映射不代表国服内容已经核验。名称来源与后续翻译约定见 [docs/localization.md](docs/localization.md)。

## 技术栈与运行前提

- Node.js 24.19.0 或兼容的 Node 24 新补丁；pnpm **11.25.0**。
- React 19 + TypeScript 5.9 + Vite 7；Fastify 5 + node-postgres。
- Docker Desktop（Linux containers）及 Docker Compose；PostgreSQL **17**。
- 所有 npm 直接依赖固定版本，完整依赖由 `pnpm-lock.yaml` 锁定。官方基础镜像也固定 SHA-256 digest。

没有单独安装 Node/pnpm 时，Windows 脚本可发现当前用户的 Codex bundled runtime；通常开发环境仍建议安装独立 Node 24 和指定 pnpm。Docker 默认 PATH 缺失时，脚本也能发现官方的 per-user 安装位置。

## 一次性准备

在 PowerShell 中进入本项目目录：

```powershell
.\scripts\Setup-Dev.ps1
```

脚本会选择符合版本要求的 Node 24（本机旧 Node 不会被替换），检查 Docker daemon、安装锁定依赖，并创建 `.env` 和 `.local/secrets/`。管理账号与应用账号使用不同的随机密码；已存在的配置与密码文件不会被覆盖。脚本只为当前 PowerShell 终端加入工具 PATH，不修改系统 PATH。随后可在同一终端直接执行 `pnpm`、`node` 和 `docker`。**保留 `.local/secrets/`，它们与已有数据库卷中的密码对应。** 不要把这些文件上传到 GitHub。Linux 上密码目录为 0700、文件为 0444，确保 host 私有目录与容器中不同非 root 用户的只读访问兼容。

在已配置 Node/pnpm 的环境，也可执行：

```sh
node scripts/setup.mjs
pnpm install --frozen-lockfile
```

## 本地运行

完整验证环境（前端 + API + 数据库 + 自动迁移）：

```powershell
.\scripts\Start-Dev.ps1 -Backend
```

| 服务 | 默认地址 | 说明 |
|---|---|---|
| 前端 | http://localhost:5180 | Nginx 提供静态文件，并代理 `/api/` |
| API | http://localhost:3080/health/ready | 返回数据库就绪状态 |
| PostgreSQL | 127.0.0.1:55432 | 数据库 `bp_helper`，普通应用账号 `bph_app` |

容器端口只绑定本机回环地址。项目使用 `bp-helper` Compose 命名空间，独立数据卷 `bp-helper_pgdata`，避免与现有 Flag 项目冲突。现有本机 MySQL 不参与本项目。

仅启动静态前端：

```powershell
.\scripts\Start-Dev.ps1
```

如完整环境已在运行，先执行 `Stop-Dev.ps1` 再选择静态模式；没有指定 profile 的 `up` 不会自动停止已启动的后端。静态前端和推荐可独立运行，不依赖可选后端。

停止本项目，保留数据：

```powershell
.\scripts\Stop-Dev.ps1
```

Docker Compose 等价操作为 `docker compose --profile backend up -d --build --wait`、`docker compose --profile backend stop`。不要用 `down -v` 清理日常开发环境。

需要热更新开发时，停止 Docker 前端/API以释放对应端口，保留数据库运行，在两个终端分别运行 `pnpm dev` 和 `pnpm dev:api`。Vite 将 `/api` 代理到本机 3080。修改 Docker 对外映射端口可编辑 `.env`；Vite/API热更新端口应同步检查脚本及代理配置。

## 验证

```sh
pnpm check
pnpm smoke
```

`check` 运行类型检查、API 正常/异常路径、组合合法性、固定队友、确定性、地形/熟练度变化、知识来源/许可/区域/过期阻断、本地设置校验等测试，以及前后端构建。`smoke` 要求完整 Docker 环境已启动，检查静态文件、API 代理和数据库就绪。静态模式单独验证：`pnpm smoke -- --static`（或 `node scripts/smoke.mjs --static`）。

后端接口目前只有 `/health/live`、`/health/ready`、`/api/v1/system`。数据库不可用时 readiness 返回 503，liveness 仍反映进程是否运行；错误响应不暴露连接参数或密码。

## 数据库与备份

迁移由 `migrate` 容器在 API 启动前执行，使用事务、单项目 advisory lock 和 SHA-256 校验。已应用的迁移不可原地修改，新增迁移使用新编号。迁移账号 `bph_admin` 与 API 账号 `bph_app` 分离；API 当前只有业务表读取权限。

需要手动重复迁移时执行 `docker compose --profile backend run --rm migrate`。`pnpm db:migrate` 默认 `.env` 中为应用账号，管理操作需在进程环境设置 `PGUSER=bph_admin` 和 `PGPASSWORD_FILE=.local/secrets/db-admin-password.txt`，不需要把密码写入命令。

```powershell
.\scripts\Backup-Database.ps1
```

备份位于 `.local/backups/`，脚本用 `pg_restore --list` 验证格式并输出文件 SHA-256。恢复前应另行备份并在隔离数据库演练；本仓库没有自动覆盖已有数据库的脚本。

## 目录

```text
apps/web/             3v3 组合、英雄池、本地设置与来源说明
apps/api/             可选薄服务、健康检查与迁移 runner
packages/domain/      版本、知识/许可类型、参考包、纯函数推荐
infra/docker/         Dockerfile、Nginx
infra/postgres/       初始角色与追加式迁移
scripts/              环境准备、启动、停止、备份与 smoke
docs/                设计决策与验证记录
```

未接入付费 LLM API、云数据库、Redis 或训练服务。界面使用有条件允许的游戏图片，不增加在线推荐服务或云资源费用。上线部署、域名和官方玩家 API 配置由后续明确任务安排。

## GitHub 与后续开发

仓库默认私有；`.env`、`.local/`、缓存、依赖、构建输出和数据库备份均排除在版本控制与 Docker build context 之外。初始准备提交会同步到 `main`，远端地址和实际验证记录见 [docs/preparation-status.md](docs/preparation-status.md)。

后续按 [中文产品路线](docs/product-roadmap.md) 深化国服普通推荐、持续核验 BP 流程，再加入英文版与语言选择，并独立维护国际服覆盖。每次扩充知识都保留来源、使用范围和版本，先验证再发布；不会把未经实战验证的规则分数解释成胜率。
