# BP Helper

面向国服与国际服的荒野乱斗 BP 助手。当前交付为**基础环境与可运行骨架**：前端预览、可选轻量 API、独立 PostgreSQL、迁移、测试和 Docker 配置。尚未实现英雄推荐、账号注册或真实游戏数据导入。

技术方向来自本项目聊天【Core · 设计思路】：网页优先，浏览器中完成可解释推荐；首版免登录，本地英雄档案；两服规则和知识按版本分开维护。总体设计和本阶段边界见 [docs/architecture.md](docs/architecture.md)。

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

如完整环境已在运行，先执行 `Stop-Dev.ps1` 再选择静态模式；没有指定 profile 的 `up` 不会自动停止已启动的后端。静态前端可以独立运行，页面会明确显示可选后端未就绪。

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

`check` 运行类型检查、API 的正常/异常路径测试和前后端构建。`smoke` 要求完整 Docker 环境已启动，检查静态文件、API 代理和数据库就绪。静态模式单独验证：`pnpm smoke -- --static`（或 `node scripts/smoke.mjs --static`）。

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
apps/web/             React 页面与未来交互层
apps/api/             可选薄服务、健康检查与迁移 runner
packages/domain/      两服标识与推荐版本上下文
infra/docker/         Dockerfile、Nginx
infra/postgres/       初始角色与追加式迁移
scripts/              环境准备、启动、停止、备份与 smoke
docs/                设计决策与验证记录
```

第一阶段未接入付费 LLM API、云数据库、Redis、训练服务或第三方素材。当前没有新增云资源费用。上线部署、域名和官方玩家 API 配置由后续明确任务安排。

## GitHub 与后续开发

仓库默认私有；`.env`、`.local/`、缓存、依赖、构建输出和数据库备份均排除在版本控制与 Docker build context 之外。初始准备提交会同步到 `main`，远端地址和实际验证记录见 [docs/preparation-status.md](docs/preparation-status.md)。

下一阶段先核对两服 BP 流程、确定首批地图和可信来源，再实现 BP 状态机与纯函数推荐引擎；当前预览页面不会给出未经审核的英雄强度、胜率或策略结论。
