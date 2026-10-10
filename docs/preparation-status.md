# 基础准备验收记录

日期：2026-10-11（Asia/Shanghai）。依据：本项目聊天【Core · 设计思路】和本轮基础准备请求。

## 已建立

- 本地工程：`D:\Anything\BP Helper`，Git 分支 `main`。
- 私有 GitHub 仓库：[XuRiddle/BP-Helper](https://github.com/XuRiddle/BP-Helper)。
- React / TypeScript / Vite 前端，Fastify 薄 API，pnpm 11.25.0 workspace 与锁文件。
- PostgreSQL 17.11，数据库 `bp_helper`；`bph_admin` 管理账号和 `bph_app` 只读应用账号。
- 独立 Docker Compose 项目 `bp-helper`；持久数据卷 `bp-helper_pgdata`。
- 端口：前端 5180、API 3080、数据库 55432，均只绑定回环地址。
- 随机密码、可重复环境准备、启动/停止/备份脚本、追加式迁移与 CI。

本机 Docker Desktop 原本已运行，只是 CLI 不在当前终端 PATH。脚本支持官方 per-user 安装位置。普通终端原有 Node 22；准备脚本选择可用的 Node 24.19.0，容器使用固定 digest 的 Node 24.21.0。两种 Node 24 环境的构建均已验证。

## 本地验证结果

| 验证 | 结果 |
|---|---|
| TypeScript 类型检查 | 前端、API、domain 全部通过 |
| 单元/服务测试 | 10 项通过，包括数据库异常响应、关闭资源、非法端口 |
| 前后端 production build | 本机和 Docker 中均通过 |
| 依赖重装/准备脚本重复运行 | frozen lockfile 安装成功，配置与密码保留 |
| Compose 配置与完整启动 | web/api/db healthy，migrate 退出码 0 |
| HTTP smoke | 静态资源、缺失资源 404、API 代理、DB readiness 通过 |
| 纯静态模式 | 后端停止后网页仍可运行，有明确状态提示 |
| PostgreSQL 约束 | 两服分别允许相同版本，服内重复版本被拒绝；未知服和无来源知识被拒绝 |
| 应用账号权限 | 无 superuser/建库/建角色权限，无知识写入或迁移元数据写入权限 |
| 重复迁移 | 已应用迁移跳过且 checksum 一致 |
| 数据库异常与恢复 | 停 DB 时 live=200、ready=503；恢复 DB 后 ready=200 |
| 数据持久化 | 停启后 regions=2、knowledge_releases=0、迁移记录=1 |
| 备份和恢复 | custom-format dump 可读取，并在新建隔离库完整恢复上述记录 |
| 浏览器验证 | 390px、1280px 无横向溢出；重连按钮可恢复就绪提示 |
| 数据保护 | 新数据库测试写入已回滚，隔离恢复库已删除；本项目数据卷和本地密码保留 |
| 现有项目状态 | Flag 三个原容器继续运行，原有服务和 MySQL 未改动 |

本地备份在 `.local/backups/`，桌面和手机截图在 `.local/previews/`，均不提交。网页当前是工程预览，不包含已实现的 BP 推荐。

## CI 与范围

GitHub Actions 已配置为验证类型、测试、构建、完整 Docker 启动、API/数据库 smoke、真实约束检查及重复迁移，第三方 Actions 固定 commit SHA。远端运行结果以 [Actions 页面](https://github.com/XuRiddle/BP-Helper/actions) 为准，本文表格记录本地验收。

本次没有接入游戏账号/API token、真实英雄/地图/规则数据、云服务器、域名、付费数据库或在线模型。没有新增付费云资源。下一阶段先核验两服当前规则、首批地图和知识来源，再实现 BP 状态机与浏览器推荐引擎。
