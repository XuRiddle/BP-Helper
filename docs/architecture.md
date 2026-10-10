# 总体设计与基础准备决策

## 依据和边界

本文件落实本项目聊天【Core · 设计思路】的技术方向。用户已在该聊天确认同时服务国服、国际服；以学生独立开发、现金预算 2000 元以内为约束。初始规模按个人和小圈子验证处理。

本阶段完成运行环境与工程底座。地图、英雄、装备、规则、推荐算法、账号及商业化均属于后续功能；游戏规则不能仅凭前一聊天的快照直接作为当前实现事实。

## 技术决策

1. **React + TypeScript + Vite**：保持设计方案建议和可参考项目的技术方向，前端可独立静态部署。
2. **浏览器引擎**：后续 BP 状态机和推荐采用纯函数；相同输入和相同版本应产生相同结果。页面、知识、规则与推荐逻辑分开。
3. **可选 Fastify API**：准备最小健康检查服务，为将来的公开玩家资料代理和跨设备同步留入口。首版前端无需依赖后端运行。
4. **PostgreSQL 17**：原方案明确建议后续 PostgreSQL。本次提前建立独立开发数据库，关系约束保存版本身份，JSONB 容纳结构化知识包。MySQL同样能承担普通业务，但此时维护第二种数据库没有收益；不连接、不修改已有 MySQL 和 Flag 数据库。
5. **pnpm workspace**：`apps/web`、`apps/api`、`packages/domain`共享锁文件与类型规范。不引入 monorepo 编排框架。
6. **Docker Compose profiles**：默认只有静态前端，`backend` profile 增加数据库、一次性迁移及 API；低预算正式首版仍可静态发布。
7. **私有 GitHub**：基础准备提交、CI 和后续开发统一在 `main` 起步；代码公开和许可证另作决定。当前未复制第三方源码、模型或游戏素材。

## 两服和版本

`packages/domain` 规定 `cn | global`，并预留 `region、patchId、seasonId、rulesetId、knowledgeVersion、engineVersion`。具体段位流程、等级门槛、禁选顺序、装备要求都需要对应版本实机或官方来源核验，不在工程代码里先写死。

数据库 `regions` 仅包含国服、国际服的身份登记。`knowledge_releases`按两服和规则版本隔离，要求知识 payload、至少一个来源、审核人、审核时间，并使用组合唯一约束。初始状态为空。

后续 BP 记录还应包含 `mapId、modeId、先手方、选位、禁用槽位、选择记录`，本阶段不创建占位业务 API 或虚构游戏样本。

## 数据与凭据

原始来源、审核草稿和发布知识应保留 provenance；数据导入不应覆盖唯一来源。迁移不可变并校验 checksum，数据库卷持久化。

数据库使用单独管理角色与最低限度应用角色。随机密码仅在本地忽略目录中保存，经 Docker secret 文件注入；连接异常不会在响应中披露详细参数。文件 secret 是本机明文文件，并非加密保险库；应保护本机账号和备份。

API 目前只绑定本地开发端口，无业务写入能力。公开部署前需要根据新增功能安排 TLS、鉴权、限流、日志与数据保留规则，本次没有进行生产服务器修改。

## 本阶段后的顺序

- 用两服当前客户端与官方来源核验 BP 流程、地图池与版本。
- 确定首批地图与资料来源，记录覆盖与审核状态。
- 建立 BP 场景集和可撤销、可重放的状态机。
- 引入可解释规则评分，再验证玩家英雄池和熟练度的影响。
- 小圈子试用；根据使用体验决定是否加入账号和服务端持久化。

官方技术资料：

- [Vite 起步](https://vite.dev/guide/)
- [pnpm workspace](https://pnpm.io/workspaces)
- [Docker Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/)
- [PostgreSQL 版本支持](https://www.postgresql.org/support/versioning/)
- [node-postgres 连接配置](https://node-postgres.com/features/connecting)
