import { useEffect, useMemo, useState } from 'react';
import {
  CN_REFERENCE_PACK, GLOBAL_REFERENCE_PACK, TEAM_RESEARCH_SOURCE, ROLE_NAMES, recommendTeams, mapTeamResearch, lineupLabel, lineupSize,
  type CatalogMap, type KnowledgePack, type ModeId, type Region, type TeamRecommendation,
} from '@bp-helper/domain';
import { defaultPreferences, loadRegionalPreferences, parseRegion, preferenceKey, REGION_KEY, reviewDate, type Preferences } from './preferences';
import { CHINESE_NAME_REFERENCE, chinesePresentation } from './presentation';
import { ChinaReferenceNotice, MapLibrary, RegionStatus, TeamReference } from './MapLibrary';
import { ASSET_COUNTS, ASSET_USAGE_URL, GameImage, brawlerImageUrl, modeImageUrl, MODE_ART } from './GameArt';
import { GameSetup, ModePicker } from './GameSetup';
import { HeroPool } from './HeroPool';
import { restorePool, setAvailable, setLocked, selectLineupMap, moveDuelHero } from './team-selection';
import { RankedPage } from './RankedPage';

const packs: Readonly<Record<Region, KnowledgePack>> = { global: chinesePresentation(GLOBAL_REFERENCE_PACK), cn: chinesePresentation(CN_REFERENCE_PACK) };
const rightsLabels = {
  'conditional-policy': '受官方政策约束', 'limited-factual-reference': '仅有限事实核对', original: '项目原创', 'permission-pending': '等待许可',
} as const;

function initialPreferences(): Record<Region, Preferences> {
  try { return loadRegionalPreferences(localStorage, packs); }
  catch { return { global: defaultPreferences(packs.global), cn: defaultPreferences(packs.cn) }; }
}
function initialRegion(): Region {
  try { return parseRegion(localStorage.getItem(REGION_KEY)); }
  catch { return 'global'; }
}

function TeamCard({ team, rank, pack }: { team: TeamRecommendation; rank: number; pack: KnowledgePack }) {
  return <article className="team-card" aria-labelledby={'team-' + rank}>
    <div className="team-heading"><h3 id={'team-' + rank}>{team.members[0]?.assignment.startsWith('第1位出场') ? '出场方案' : '组合'} <strong>{String(rank).padStart(2, '0')}</strong>{rank === 1 && <span className="team-label">优先参考</span>}</h3>
      <div className="score"><strong>{team.score}</strong><span>规则匹配分</span></div></div>
    <ul className="members">
      {team.members.map(member => <li key={member.brawler.id}>
        <GameImage src={brawlerImageUrl(member.brawler.id)} alt={member.brawler.name + '头像'} className="avatar-art" eager />
        <span className={'role-token ' + member.brawler.role}>{ROLE_NAMES[member.brawler.role]}</span>
        <div><strong>{member.brawler.name}</strong><span className="canonical-name" lang="en">{GLOBAL_REFERENCE_PACK.brawlers.find(brawler => brawler.id === member.brawler.id)?.name}</span><span className="member-mechanics">{[member.brawler.profile ? ('主攻距离档：' + { short: '近', medium: '中', long: '远' }[member.brawler.profile.range]) : '', member.brawler.profile?.distanceDamage === 'falloff' ? '远距伤害衰减' : member.brawler.profile?.distanceDamage === 'growth' ? '随距离增伤' : '', ...member.brawler.mechanics.map(mechanic => mechanic.name)].filter(Boolean).join(' · ') || '暂仅定位参考'}</span><span>{member.assignment}</span></div>
      </li>)}
    </ul>
    <p className="team-plan">{team.plan}</p>
    <details className="team-details"><summary>评分、风险与依据</summary>
      <dl className="breakdown">{team.breakdown.map(part => <div key={part.label}>
        <dt>{part.label}<strong>{part.points > 0 ? '+' : ''}{part.points}</strong></dt><dd>{part.explanation}</dd>
      </div>)}</dl>
      <h4>使用前确认</h4><ul className="risk-list">{team.risks.map(risk => <li key={risk}>{risk}</li>)}</ul>
      <h4>依据来源</h4><ul className="source-links">{team.sourceIds.map(id => {
        const source = pack.sources.find(candidate => candidate.id === id)!;
        return <li key={id}><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a></li>;
      })}</ul>
      <p className="muted small">{pack.referenceBasis && '本组合使用国服前一版参考估算。'}策略与分工为项目原创假设，尚未由职业玩家或对战样本验证。</p>
    </details>
  </article>;
}

function SourcesView({ pack }: { pack: KnowledgePack }) {
  return <section className="sources-view" aria-labelledby="sources-title">
    <p className="eyebrow">让每条建议都能追溯</p><h1 id="sources-title">资料从哪里来，<br />怎样进入推荐。</h1>
    <p className="description">先核对游戏事实，再编写或取得授权的策略知识。作者署名与来源链接不能替代许可；AI 改写也不能自动消除版权问题。</p>
    {pack.referenceBasis && <ChinaReferenceNotice pack={pack} />}
    <div className="source-guide">
      <article><span className="step">01 / 事实</span><h2>官方资料与客户端</h2><p>核对模式、技能、平衡改动和地图。保存服务器、生成日期、链接、核查日期与哈希；当前参考包覆盖{pack.maps.length}张地图派生特征与{pack.brawlers.length}位英雄的基础能力。{pack.referenceBasis && '国服适用性另按参考假设标注。'}</p></article>
      <article><span className="step">02 / 经验</span><h2>作者授权与自有复盘</h2><p>地图打法、组合、条件性克制，优先自己记录或约请作者提供。书面确认摘要、结构化、展示与 AI 用途，付费内容单独协商。</p></article>
      <article><span className="step">03 / 发布</span><h2>逐条审核，按服分开</h2><p>授权资料 → 结构化草稿 → 来源和条件核对 → 版本化发布。未经核查或用途未获许可的条目不能进入推荐；平衡更新后复核。</p></article>
    </div>
    <div className="notice"><strong>Wikipedia / Wiki 可以参考，但要逐页检查。</strong><p>Wikipedia 文本、其他 Wiki 文本和其中图片的许可可能不同。CC BY-SA 的改编内容须遵守署名、标明修改与相同许可等条件，不能因为页面能阅读就把整站内容导入。</p>
      <a href="https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content" target="_blank" rel="noreferrer">Wikimedia 使用条款 ↗</a>
      <span className="link-divider"> / </span><a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0 ↗</a>
    </div>
    <h2 className="section-title">当前来源登记</h2>
    <p className="muted">核查日期 {pack.checkedAt}。下列状态仅说明本项目当前的有限用途，不等于获得整库、素材或 AI 训练许可。</p>
    <p className="muted small">中文显示名于 {CHINESE_NAME_REFERENCE.checkedAt} 对照 <a href={CHINESE_NAME_REFERENCE.brawlersUrl} target="_blank" rel="noreferrer">中文英雄目录</a> 与 <a href={CHINESE_NAME_REFERENCE.mapsUrl} target="_blank" rel="noreferrer">中文地图目录</a> 核对。国服参考包借用名称及明确标注的布局/基础能力，不代表国服实机核验。</p>
    <div className="source-grid">{[...pack.sources, ...(pack.context.region === 'global' ? [TEAM_RESEARCH_SOURCE] : [])].map(source => <article className="source-card" key={source.id}>
      <span className="badge">{rightsLabels[source.rightsStatus]}</span><h3>{source.title}</h3><p>{source.rightsNote}</p>
      <a href={source.url} target="_blank" rel="noreferrer">查看原始来源 / 政策 ↗</a>
    </article>)}</div>
    <article className="source-card asset-source"><span className="badge">素材 · 有条件使用</span><h3>英雄头像、模式图标与地图俯视图</h3><p>Brawlify CDN 的公开说明允许直接引用和下载素材，并要求遵守 Supercell 玩家内容条款。本地保存{ASSET_COUNTS.brawlers}张英雄头像、{ASSET_COUNTS.modes}张模式图标和{ASSET_COUNTS.maps}张地图底图的原始文件及哈希；按核验过的 ID 对应，保持完整比例。未核验条目显示缺图状态。</p><p>游戏素材仅用于非官方攻略与识别，不作改绘或模型训练，不表示获得商业收费、商标或第三方统计整库许可。地图可能随游戏更新，以本局客户端为准。</p><a href={ASSET_USAGE_URL} target="_blank" rel="noreferrer">CDN 使用说明 ↗</a><span className="link-divider"> / </span><a href="https://supercell.com/en/fan-content-policy/cn/" target="_blank" rel="noreferrer">官方玩家内容条款 ↗</a></article>
    <div className="notice"><strong>本阶段尚无博主、职业玩家或第三方统计整库授权。</strong><p>当前只整理基本目录事实与9个地图页面各一个阵容名单例子，保留来源链接；未导入长文、视频转录或数值统计表。取得相应用途许可且核对统计口径后，再接入完整统计与作者经验。</p></div>
  </section>;
}

export function App() {
  const [view, setView] = useState<'teams' | 'ranked' | 'library' | 'sources'>(() => ['#ranked', '#draft-advice-title', '#draft-board-title'].includes(window.location.hash) ? 'ranked' : 'teams');
  const [region, setRegion] = useState<Region>(initialRegion);
  const [regionalPreferences, setRegionalPreferences] = useState(initialPreferences);
  const preferences = regionalPreferences[region];
  const pack = packs[region];
  function setPreferences(update: (current: Preferences) => Preferences) {
    setRegionalPreferences(current => ({ ...current, [region]: update(current[region]) }));
  }
  const [storageFailed, setStorageFailed] = useState(false);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'auto' }); }, [view, region]);
  useEffect(() => { window.history.replaceState(null, '', view === 'ranked' ? '#ranked' : window.location.pathname + window.location.search); }, [view]);
  useEffect(() => {
    try {
      for (const server of ['global', 'cn'] as const) localStorage.setItem(preferenceKey(server), JSON.stringify(regionalPreferences[server]));
      localStorage.setItem(REGION_KEY, region); setStorageFailed(false);
    }
    catch { setStorageFailed(true); }
  }, [regionalPreferences, region]);
  const maps = pack.maps.filter(map => map.modeId === preferences.modeId);
  const selectedMap = maps.find(map => map.id === preferences.mapId)!;
  const research = region === 'global' ? mapTeamResearch(selectedMap.id) : undefined;
  const asOf = reviewDate(new Date());
  const result = useMemo(() => recommendTeams({ region, asOf, modeId: preferences.modeId, mapId: preferences.mapId,
    pool: preferences.pool, lockedIds: preferences.lockedIds, ...(preferences.terrainOverride ? { terrain: preferences.terrain } : {}) }, pack), [preferences, region, asOf, pack]);

  function changeMode(modeId: ModeId) {
    const map = pack.maps.find(candidate => candidate.modeId === modeId)!;
    setPreferences(current => selectLineupMap(current, map));
  }
  function changeMap(mapId: string) {
    const map = maps.find(candidate => candidate.id === mapId)!;
    setPreferences(current => selectLineupMap(current, map));
  }
  function chooseCatalogMap(item: CatalogMap) {
    const map = pack.maps.find(candidate => candidate.id === item.id);
    if (!map) return;
    setPreferences(current => selectLineupMap(current, map));
    setView('teams');
  }
  function tryReference(ids: string[]) {
    setPreferences(current => {
      const unlocked: Preferences = { ...current, lockedIds: [] };
      return ids.reduce<Preferences>((next, id) => setLocked(next, pack, id, true), unlocked);
    });
  }

  return <main>
    <a className="skip-link" href="#main-content" onClick={event => { if (view === 'ranked') { event.preventDefault(); const content = document.getElementById('main-content'); content?.scrollIntoView(); content?.focus({ preventScroll: true }); } }}>跳到主要内容</a>
    <header className="site-header"><a className="brand" href="#" onClick={event => { event.preventDefault(); setView('teams'); }}>
      <strong>BP</strong><span>HELPER<small>荒野乱斗阵容助手</small></span></a>
      <nav aria-label="主要导航"><button className="nav-button" aria-pressed={view === 'teams'} onClick={() => setView('teams')}>阵容推荐</button>
        <button className="nav-button" aria-pressed={view === 'ranked'} onClick={() => setView('ranked')}>排位 BP</button>
        <button className="nav-button" aria-pressed={view === 'library'} onClick={() => setView('library')}>模式与地图</button>
        <button className="nav-button" aria-pressed={view === 'sources'} onClick={() => setView('sources')}>资料与许可</button></nav>
    </header>
    <div className="region-row"><span className="region-label" id="region-label">你玩的服务器</span>
      <div className="region-switch" role="group" aria-labelledby="region-label">
        <button aria-pressed={region === 'global'} onClick={() => setRegion('global')}>国际服</button>
        <button aria-pressed={region === 'cn'} onClick={() => setRegion('cn')}>国服 <small>第55赛季 · 参考版</small></button>
      </div><span className="locale-note">中文版 · 免登录</span></div>
    <div id="main-content" tabIndex={-1}>
    {view === 'sources' ? <SourcesView pack={pack} /> : view === 'library' ? <MapLibrary key={region} region={region} onChoose={chooseCatalogMap} /> : view === 'ranked' ? <RankedPage key={region} pack={pack} pool={preferences.pool} asOf={asOf} onPool={() => setView('teams')} /> : <>
      <section className="intro team-intro"><div><p className="eyebrow">你的下一场 {lineupLabel(preferences.modeId)}，从这里选阵容</p><h1>组好阵容，<span>准备开打。</span></h1>
        <p className="description">{preferences.modeId === 'duels' ? '选一张地图，安排自己的三位出场英雄。' : `选一张地图，挑出可用英雄。一起补位，找到${lineupSize(preferences.modeId) === 5 ? '五' : '三'}个人的配合。`}</p></div>
        <div className="intro-preview" aria-hidden="true">
          <GameImage src={modeImageUrl(MODE_ART[preferences.modeId].id)} className="mode-art" eager />
          <div><strong>{pack.modes.find(mode => mode.id === preferences.modeId)?.name}</strong><span>{selectedMap.name}</span><small>{region === 'cn' ? '国服前一版参考' : '国际服基础参考'}</small></div>
        </div>
      </section>
      <RegionStatus region={region} />
      {region === 'cn' && <ChinaReferenceNotice pack={pack} />}
      <>
        <div className="reference-note"><strong>地图与能力组合参考</strong><span>{pack.modes.length} 个模式 · {pack.maps.length} 张内置分析地图 · {pack.brawlers.length} 位参考英雄。规则匹配分不是胜率，完整当前 Meta 尚未验证。</span></div>
        <ModePicker pack={pack} selected={preferences.modeId} onChange={changeMode} />
        <div className="planner">
          <div className="setup-column">
            <GameSetup key={region + '-map'} pack={pack} preferences={preferences} onChooseMap={changeMap}
              onTerrain={(key, value) => setPreferences(current => ({ ...current, terrain: { ...current.terrain, [key]: value }, terrainConfirmed: false, terrainOverride: true }))}
              onConfirm={() => setPreferences(current => ({ ...current, terrainConfirmed: true }))}
              onResetTerrain={() => setPreferences(current => ({ ...current, terrain: { ...selectedMap.terrain }, terrainConfirmed: false, terrainOverride: false }))} />
            <HeroPool key={region + '-pool'} pack={pack} preferences={preferences}
              onAvailable={(id, available) => setPreferences(current => setAvailable(current, pack, id, available))}
              onLocked={(id, locked) => setPreferences(current => setLocked(current, pack, id, locked))}
              onMove={(id, direction) => setPreferences(current => moveDuelHero(current, id, direction))}
              onComfort={(id, comfort) => setPreferences(current => ({ ...current, pool: current.pool.map(entry => entry.brawlerId === id ? { ...entry, comfort } : entry) }))}
              onRestore={() => setPreferences(current => restorePool(current, pack))}
              onClear={() => setPreferences(current => ({ ...current, pool: [], lockedIds: [] }))} storageFailed={storageFailed} />
          </div>
          <section className="recommendations" aria-labelledby="results-title"><div className="results-heading"><h2 id="results-title" tabIndex={-1}><span className="step-number">03</span> 这一局这样组</h2>
            <span className="result-count" role="status" aria-live="polite">{result.status === 'ok' ? '评估 ' + result.evaluatedCount + ' 种组合 · ' + result.teams.length + ' 套方案' : '等待有效条件'}</span></div>
            {result.status === 'blocked' ? <div className="empty-state" role="alert"><h3>还需要一点准备</h3><p>{result.message}</p><a className="action-link" href={selectedMap.terrainReview === 'player-required' && !preferences.terrainConfirmed ? '#settings-title' : '#pool-title'}>{selectedMap.terrainReview === 'player-required' && !preferences.terrainConfirmed ? '先确认本局地形' : '去选择可用英雄'}</a></div>
              : <>{lineupSize(preferences.modeId) === 5 && <p className="notice compact small">{result.warnings[2]}</p>}{result.teams.map((team, index) => <TeamCard team={team} rank={index + 1} pack={pack} key={region + team.id} />)}</>}
            {research && <TeamReference research={research} onTry={tryReference} />}
            <details className="coverage"><summary>覆盖范围与版本</summary><p>{pack.coverageNote}</p>{result.status === 'ok' && <p>{result.warnings[2]}</p>}<p>各定位组合保留前8套展示候选，优先减少非固定英雄重合。完整装备、特殊增益与技能继承尚未进入，排名不是当前强度榜。</p><p>知识核查 {pack.checkedAt}；需在 {pack.recheckAfter} 前复核，发生平衡或布局改动应提前复核。</p>
              <p>知识 {pack.context.knowledgeVersion} · 引擎 {pack.context.engineVersion}。当前客户端补丁与赛季尚未确认，不宣称支持完整版本 Meta。</p></details>
          </section>
        </div>
        <a className="mobile-results-link" href="#results-title">{result.status === 'ok' ? '查看 ' + result.teams.length + ' 套阵容' : '查看待确认条件'}</a>
      </>
    </>}
    </div>
    <footer><p>独立制作的非官方作品，未获得 Supercell 认可或赞助。更多信息见 <a href="https://supercell.com/en/fan-content-policy/cn/" target="_blank" rel="noreferrer">Supercell 玩家内容条款</a>。</p>
      <p>英雄头像、模式图标与地图底图由 <a href={ASSET_USAGE_URL} target="_blank" rel="noreferrer">Brawlify 公共 CDN</a> 提供；游戏素材版权归相应权利人所有。</p>
      <span>BP Helper · 中文版 · 地图目录与原创规则参考</span></footer>
  </main>;
}
