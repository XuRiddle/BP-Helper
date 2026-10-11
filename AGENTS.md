# BP Helper 项目约定

- 默认使用中文沟通；修改前阅读 README.md 和 docs/architecture.md。
- 当前为基础组合原型，下一阶段国服优先。保留 React/TypeScript/Vite 前端、可选 Fastify API、PostgreSQL 和 pnpm workspace。
- 中文版优先完成和验收；主流程稳定后增加语言选择和英文版，至少支持中文、英文，其他语言随后按需求扩展。当前不提前提供未完成的英文界面。
- 界面语言与游戏服务器独立；名称通过稳定 ID 映射，翻译不得改变评分、版本、英雄池或区域隔离。阶段顺序与验收见 docs/product-roadmap.md，多语言约定见 docs/localization.md。
- 后续 BP 状态机与推荐引擎应为可复现的纯函数；网页核心保持可以独立静态运行。
- 国服 cn 与国际服 global 的规则、知识、统计和版本不可混用。游戏规则、数值和结论必须有当前可信来源，不得虚构样本或胜率。
- 不连接或修改本机现有 MySQL 和 Flag 数据库。默认端口为 5180、3080、55432，Compose 项目为 bp-helper。
- `.env`、`.local/` 包含本地配置、随机密码、工具缓存和备份，不得提交或打印秘密。新服务使用最小必要权限。
- 迁移只能追加新编号，已应用 SQL 不得原地改写。禁止以删除数据库卷作为常规修复方式。
- 修改后运行与范围相符的验证：通常 pnpm check；容器或数据库改动加 Compose/smoke 和 scripts/verify-database.sql。
- 不增加未要求的游戏功能、账号系统、在线 LLM、云资源、生产部署或大规模采集。
