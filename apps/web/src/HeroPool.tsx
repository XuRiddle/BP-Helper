import { useState } from 'react';
import { ANNOUNCED_BRAWLERS, CN_ANNOUNCED_BRAWLERS, GLOBAL_BRAWLER_CATALOG, GLOBAL_REFERENCE_PACK, ROLE_NAMES, lineupSize, type BrawlerRole, type Comfort, type KnowledgePack } from '@bp-helper/domain';
import { GameImage, brawlerImageUrl } from './GameArt';
import type { Preferences } from './preferences';

const comfortChoices: { value: Comfort; text: string; label: string }[] = [
  { value: 'learning', text: '未填', label: '未填或刚接触' },
  { value: 'comfortable', text: '熟练', label: '能熟练使用' },
  { value: 'practiced', text: '很熟', label: '很熟悉' },
];
export function HeroPool({ pack, preferences, onAvailable, onLocked, onMove, onComfort, onRestore, onClear, storageFailed }: {
  pack: KnowledgePack; preferences: Preferences; onAvailable: (id: string, available: boolean) => void;
  onLocked: (id: string, locked: boolean) => void; onComfort: (id: string, comfort: Comfort) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onRestore: () => void; onClear: () => void; storageFailed: boolean;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'available' | 'locked'>('all');
  const [role, setRole] = useState<BrawlerRole | ''>('');
  const [visibleCount, setVisibleCount] = useState(24);
  const size = lineupSize(preferences.modeId), duel = preferences.modeId === 'duels';
  const announcements = pack.context.region === 'cn' ? CN_ANNOUNCED_BRAWLERS : ANNOUNCED_BRAWLERS;
  const matchingAnnouncements = query.trim() ? announcements.filter(b => `${b.chineseName} ${b.name} ${b.id}`.toLocaleLowerCase('en-US').includes(query.trim().toLocaleLowerCase('en-US'))) : [];
  const filtered = pack.brawlers.filter(brawler => `${brawler.name} ${GLOBAL_REFERENCE_PACK.brawlers.find(item => item.id === brawler.id)?.name} ${brawler.id}`.toLocaleLowerCase('en-US').includes(query.trim().toLocaleLowerCase('en-US'))
    && (!role || brawler.role === role) && (filter === 'all' || (filter === 'locked' ? preferences.lockedIds.includes(brawler.id) : preferences.pool.some(item => item.brawlerId === brawler.id))));
  return <section className="hero-pool panel" aria-labelledby="pool-title">
    <div className="panel-heading"><h2 id="pool-title" tabIndex={-1}><span className="step-number">02</span> {duel ? '选择三位，安排出场顺序' : '选英雄，留出队友的位置'}</h2><span className="badge">{preferences.pool.length} 位可用</span></div>
    <p className="muted pool-help">列出{pack.brawlers.length}位参考英雄，支持中文、英文搜索及定位筛选。点头像选择可用英雄，点“固定”保留{duel ? '出场英雄' : '队友'}。旧英雄池和熟练度会保留；新增英雄由你选择或点击“全部可用”。</p>
    <p className="muted small">{pack.context.region === 'cn' && '国服公告已提及科斯莫，能力仍为国际服参考，请按账号实际可用情况选择。'}科斯莫的头像来源暂缺，可按名称选择。文斯上线状态待核验，单独登记。新浏览器的“全部可用”只是试算初值，请按自己的账号取消不可用英雄。</p>
    <div className="fixed-heading"><strong>{duel ? '固定出场顺序' : '固定队友'} <span>{preferences.lockedIds.length} / {size}</span></strong><span className="small muted">其余位置自动补位</span></div>
    <p className="muted small">{duel ? '固定英雄从首发起按顺序保留，可用前移/后移调整；未固定部分由推荐补齐。三位属于同一玩家，不依赖队友保护。' : size === 5 ? '五人阵容可固定五位；切回三人模式只保留前三位固定，英雄池与熟练度保留。' : '当前三人模式最多固定三位。'}</p>
    <div className="fixed-slots">{Array.from({ length: size }, (_, index) => {
      const id = preferences.lockedIds[index];
      const brawler = pack.brawlers.find(brawler => brawler.id === id);
      return <div key={index} className={'fixed-slot ' + (brawler ? 'filled' : '')}>{brawler ? <>
        <GameImage src={brawlerImageUrl(brawler.id)} className="avatar-art" eager /><span><strong>{duel && `第${index + 1}位 · `}{brawler.name}</strong><button aria-label={'移除固定' + (duel ? '出场英雄' : '队友') + brawler.name} onClick={() => onLocked(brawler.id, false)}>移除</button>
          {duel && <span className="duel-order-controls"><button disabled={index === 0} aria-label={'提前出场' + brawler.name} onClick={() => onMove(brawler.id, -1)}>前移</button><button disabled={index === preferences.lockedIds.length - 1} aria-label={'延后出场' + brawler.name} onClick={() => onMove(brawler.id, 1)}>后移</button></span>}</span>
      </> : <><strong>{duel ? '出场' : '位置'} {index + 1}</strong><span>等待固定 / 自动补位</span></>}</div>;
    })}</div>
    <div className="pool-toolbar"><label className="sr-only" htmlFor="hero-search">搜索英雄</label><input id="hero-search" type="search" placeholder="搜索英雄 / 英文名" value={query} onChange={event => { setQuery(event.target.value); setVisibleCount(24); }} />
      <div className="pool-actions"><button onClick={onRestore}>全部可用</button><button onClick={onClear}>清空</button></div></div>
    <div className="pool-filters" role="group" aria-label="筛选英雄">{([{ value: 'all', label: '全部英雄' }, { value: 'available', label: '只看可用' }, { value: 'locked', label: '只看固定' }] as const).map(item =>
      <button key={item.value} aria-pressed={filter === item.value} onClick={() => { setFilter(item.value); setVisibleCount(24); }}>{item.label}</button>)}<span className="muted small" role="status">匹配 {filtered.length} 位</span></div>
    <label className="hero-role-filter">按定位筛选 <select value={role} onChange={event => { setRole(event.target.value as BrawlerRole | ''); setVisibleCount(24); }}><option value="">全部定位</option>{Object.entries(ROLE_NAMES).map(([id, name]) => <option value={id} key={id}>{name}</option>)}</select></label>
    <div className="hero-grid">{filtered.slice(0, visibleCount).map(brawler => {
      const entry = preferences.pool.find(item => item.brawlerId === brawler.id);
      const locked = preferences.lockedIds.includes(brawler.id);
      return <article className={'hero-card ' + (entry ? 'available' : 'unavailable') + (locked ? ' locked' : '')} key={brawler.id}>
        <button className="hero-toggle" aria-label={brawler.name + '可用'} aria-pressed={Boolean(entry)} onClick={() => onAvailable(brawler.id, !entry)}>
          <GameImage src={brawlerImageUrl(brawler.id)} className="avatar-art" /><span className="hero-availability">{entry ? '可用' : '未选'}</span>
          <strong>{brawler.name}</strong><span className={'role-token ' + brawler.role}>{ROLE_NAMES[brawler.role]}</span>
        </button>
        <div className="hero-controls"><div className="segmented comfort-options" role="group" aria-label={brawler.name + '熟练度'}>{comfortChoices.map(choice => <button key={choice.value}
          aria-label={brawler.name + '熟练度：' + choice.label} aria-pressed={(entry?.comfort ?? 'learning') === choice.value} disabled={!entry} onClick={() => onComfort(brawler.id, choice.value)}>{choice.text}</button>)}</div>
          <button className="lock-button" aria-label={(locked ? '解除固定' : '固定') + brawler.name} aria-pressed={locked}
            disabled={!locked && preferences.lockedIds.length >= size} onClick={() => onLocked(brawler.id, !locked)}>{locked ? '已固定 · 解除' : duel ? '固定出场' : '固定队友'}</button></div>
      </article>;
    })}</div>
    {filtered.length > visibleCount && <button className="load-heroes" onClick={() => setVisibleCount(count => count + 24)}>加载更多英雄 · 已显示{visibleCount} / {filtered.length}</button>}
    {filtered.length === 0 && <div className="empty-state"><h3>{matchingAnnouncements.length ? '找到预告英雄，开放状态待核验' : '没有匹配的英雄'}</h3>
      {matchingAnnouncements.length ? matchingAnnouncements.map(b => <p key={b.id}><strong>{b.chineseName}（{b.name}）</strong> · {b.note} <a href={b.url} target="_blank" rel="noreferrer">查看官方公告 ↗</a></p>) : <p>试试其他名称，或查看全部英雄。</p>}
      <button onClick={() => { setQuery(''); setFilter('all'); setRole(''); }}>重置英雄筛选</button></div>}
    <details className="roster-status"><summary>抢先看 / 限时下线英雄</summary><p>{pack.context.region === 'cn' ? '国服参考池按前一批国际服内容并结合国服公告建立；' : '国际服目录'}核查 {GLOBAL_BRAWLER_CATALOG.checkedAt}；上线状态尚未核验的预告英雄不进入推荐，接口标记不直接等于玩家可用。</p>
      {announcements.map(b => <p key={b.id}><strong>{b.chineseName}（{b.name}）</strong> · {b.note} <a href={b.url} target="_blank" rel="noreferrer">官方公告（{b.announcedAt}）↗</a></p>)}
      {GLOBAL_BRAWLER_CATALOG.brawlers.filter(b => b.status === 'unavailable').map(b => <p key={b.id}><strong>{b.chineseName}（{b.name}）</strong> · 限时英雄已下线，当前不可选；不属于待上线名单。</p>)}
      {announcements.length === 0 && <p>目前没有已完成官方来源核验的待上线条目。目录不会把猜测或已下线英雄标成新英雄。</p>}
      <a href="https://supercell.com/en/games/brawlstars/blog/" target="_blank" rel="noreferrer">官方更新与抢先看公告 ↗</a></details>
    <p className={'small storage-status ' + (storageFailed ? 'storage-warning' : 'muted')} role="status">{storageFailed ? '浏览器无法保存设置，本次仍可使用；刷新后可能丢失。' : '两服的选择、固定队友和熟练度分别保存在本机浏览器。固定未选英雄时会同时标为可用。'}</p>
  </section>;
}
