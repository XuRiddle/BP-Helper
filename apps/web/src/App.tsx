import { useEffect, useState } from 'react';
import type { SystemStatus } from '@bp-helper/domain';

export function App() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = setTimeout(() => controller.abort(), 5000);
    setStatus('loading');
    fetch('/api/v1/system', { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('API unavailable');
        const result: SystemStatus = await response.json();
        if (result.service !== 'bp-helper-api') throw new Error('Unexpected response');
        if (!active) return;
        setSystem(result);
        setStatus(result.database === 'ready' ? 'ready' : 'offline');
      })
      .catch(() => { if (active) setStatus('offline'); })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [attempt]);

  return (
    <main>
      <header>
        <span className="brand">BP / HELPER</span>
        <span className="stage">开发预览 · 0.1.0</span>
      </header>
      <section className="intro">
        <p className="eyebrow">从一局清楚的 BP 开始</p>
        <h1>理解地图，<br />选出更合适的阵容。</h1>
        <p className="description">面向国服与国际服的荒野乱斗 BP 助手。先建立可解释的规则与知识，再逐步支持你的英雄池和复盘。</p>
        <div className="tags"><span>国服</span><span>国际服</span><span>网页优先</span><span>免登录起步</span></div>
      </section>
      <section className="panel" aria-labelledby="progress-title">
        <div className="panel-heading"><h2 id="progress-title">项目准备进度</h2><span className="badge">基础环境</span></div>
        <p>当前页面用于验证项目能够运行。地图、英雄资料与 BP 推荐正在等待后续开发和审核。</p>
        <ol className="milestones">
          <li><span>01</span><div><strong>基础环境</strong><p>前端骨架、容器与数据存储。</p></div><em>当前阶段</em></li>
          <li><span>02</span><div><strong>规则与知识</strong><p>分别核对两服规则、地图和资料来源。</p></div><em>待开发</em></li>
          <li><span>03</span><div><strong>快速 BP</strong><p>录入禁选状态，查看建议与理由。</p></div><em>待开发</em></li>
        </ol>
        <div className="connection" role="status" aria-live="polite">
          <span className={`dot ${status}`} />
          <span>{status === 'loading' ? '正在检查可选后端…' : status === 'ready' ? `后端与数据库已就绪 · v${system?.version}` : '静态页面可用 · 可选后端暂未就绪'}</span>
          <button type="button" onClick={() => setAttempt(value => value + 1)} disabled={status === 'loading'}>重新检查</button>
        </div>
      </section>
      <footer>独立开发的非官方工具，与 Supercell 无关联。游戏资料与规则将在审核后发布。</footer>
    </main>
  );
}
