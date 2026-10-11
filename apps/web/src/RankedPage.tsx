import { useEffect, useMemo, useState } from 'react';
import {
  DRAFT_MECHANIC_SOURCES, GLOBAL_REFERENCE_PACK, RANKED_FORMATS, RANKED_MAP_SOURCES, RANKED_RULE_SOURCE, RANKED_VERSION,
  ROLE_NAMES, defaultRankedDraft, draftSlots, nextDraftSlot, rankedFeaturedMaps, recommendDraft, updateDraft,
  type DraftAction, type DraftCandidate, type DraftSide, type KnowledgePack, type PoolEntry, type RankedDraft, type RankedFormat,
} from '@bp-helper/domain';
import { GameImage, MapViewer, Modal, MODE_ART, brawlerImageUrl, mapImageUrl, modeImageUrl } from './GameArt';
import { MapPicker, ModePicker } from './GameSetup';
import { ChinaReferenceNotice } from './MapLibrary';
import { loadRankedDraft, rankedKey } from './ranked-preferences';

const sideName = (side: DraftSide) => side === 'ally' ? '我方' : '对方';
type PickerTarget = { kind: 'ban'; side: DraftSide; index: number } | { kind: 'pick'; index: number } | { kind: 'plan' };
function HeroPicker({ pack, draft, target, onChoose, onClose }: {
  pack: KnowledgePack; draft: RankedDraft; target: PickerTarget; onChoose: (id: string | null) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [count, setCount] = useState(36);
  const slot = target.kind === 'pick' ? draftSlots(draft)[target.index]! : null;
  const title = target.kind === 'plan' ? '选择计划英雄' : target.kind === 'ban' ? `${sideName(target.side)}禁用${target.index + 1}`
    : `${draft.format === 'turn-pick' ? '第' + (target.index + 1) + '手 · ' : ''}${sideName(slot!.side)}${slot!.teamSlot}号选人`;
  const filtered = pack.brawlers.filter(b => (role === 'all' || b.role === role)
    && `${b.name} ${GLOBAL_REFERENCE_PACK.brawlers.find(original => original.id === b.id)?.name} ${b.id}`.toLocaleLowerCase('en-US').includes(query.trim().toLocaleLowerCase('en-US')));
  function disabledReason(id: string) {
    if (target.kind === 'plan') return '';
    if (target.kind === 'ban') return draft.bans[target.side].some((selected, i) => i !== target.index && selected === id) ? '同队已禁用' : '';
    if ([...draft.bans.ally, ...draft.bans.enemy].includes(id)) return '已被禁用';
    const slots = draftSlots(draft);
    return draft.picks.some((selected, i) => i !== target.index && selected === id && (draft.format === 'turn-pick' ? i < target.index : slots[i]!.side === slot!.side)) ? '已被选择' : '';
  }
  return <Modal title={title} onClose={onClose} className="draft-picker-dialog">
    <div className="draft-picker-tools"><label>搜索英雄<input type="search" placeholder="中文名、英文名或 ID" value={query} onChange={e => { setQuery(e.target.value); setCount(36); }} /></label>
      <label>英雄定位<select value={role} onChange={e => { setRole(e.target.value); setCount(36); }}><option value="all">全部定位</option>{Object.entries(ROLE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label></div>
    <p className="muted small" role="status">{filtered.length} 位参考英雄 · 队友和对手的记录不受你的英雄池限制。</p>
    {target.kind === 'pick' && draft.format === 'turn-pick' && draft.picks[target.index] && <p className="storage-warning small">修改此手会清除后续选人；可用“撤销一步”恢复。</p>}
    <div className="draft-hero-grid">{filtered.slice(0, count).map(b => {
      const reason = disabledReason(b.id);
      return <button key={b.id} disabled={Boolean(reason)} aria-label={'选择' + b.name + (reason ? ' · ' + reason : '')} onClick={() => onChoose(b.id)}>
        <GameImage src={brawlerImageUrl(b.id)} className="draft-avatar" /><span><strong>{b.name}</strong><small>{reason || ROLE_NAMES[b.role]}</small></span></button>;
    })}</div>
    {filtered.length > count && <button className="load-heroes" onClick={() => setCount(current => current + 36)}>显示更多英雄</button>}
    {filtered.length === 0 && <div className="empty-state"><p>没有找到英雄，试试英文名或清空搜索。</p><button onClick={() => { setQuery(''); setRole('all'); }}>清空筛选</button></div>}
    <button className="draft-clear-slot" onClick={() => onChoose(null)}>{target.kind === 'plan' ? '取消计划英雄' : target.kind === 'ban' ? '此位未禁用 / 清空' : '清空此位'}</button>
  </Modal>;
}
function AdviceCard({ candidate, side, onPick, phase, pack, disabled = false, simultaneous = false }: { candidate: DraftCandidate; side: DraftSide; onPick: () => void; phase: 'ban' | 'pick'; pack: KnowledgePack; disabled?: boolean; simultaneous?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const sources = [...pack.sources, ...DRAFT_MECHANIC_SOURCES];
  return <article className="draft-advice-card">
    <div className="draft-advice-heading"><GameImage src={brawlerImageUrl(candidate.brawler.id)} className="draft-avatar" /><div><h3>{candidate.brawler.name}</h3><span className={'role-token ' + candidate.brawler.role}>{ROLE_NAMES[candidate.brawler.role]}</span></div>
      <span className="draft-score">{candidate.score}<small>匹配分</small></span></div>
    <ul className="draft-reasons">{candidate.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
    <button className="yellow-button draft-use" disabled={disabled} onClick={onPick}>{phase === 'ban' ? disabled ? '我方禁用已填满' : '填入我方空禁用位' : '填入' + sideName(side) + '当前位'}</button>
    {phase === 'pick' && <div className="draft-response"><strong>{simultaneous ? side === 'ally' ? '同时选人情景：对方可考虑' : '同时选人情景：我方可考虑' : side === 'ally' ? '这样选，对方还可考虑' : '面对这一手，我方可考虑'}</strong>
      {candidate.responses.length ? <><div className="draft-response-heroes">{candidate.responses.map(response => <span key={response.brawler.id}><GameImage src={brawlerImageUrl(response.brawler.id)} className="draft-small-avatar" />{response.brawler.name}</span>)}</div>
        <button className="draft-detail-toggle" aria-expanded={expanded} onClick={() => setExpanded(current => !current)}>{expanded ? '收起回应条件' : '查看回应条件'}</button>
        {expanded && <ul>{candidate.responses.map(response => <li key={response.brawler.id}><b>{response.brawler.name}：</b>{response.reasons.join(' ')}</li>)}</ul>}</>
        : <p>{side === 'ally' ? '对方已无后续选位。' : '我方已无后续选位。'}本手主要针对已知阵容。</p>}</div>}
    <details className="draft-details"><summary>评分、风险与来源</summary><dl>{candidate.breakdown.map(part => <div key={part.label}><dt>{part.label} {part.points > 0 ? '+' : ''}{part.points}</dt><dd>{part.explanation}</dd></div>)}</dl>
      {candidate.risks.length > 0 && <ul>{candidate.risks.map(risk => <li key={risk}>{risk}</li>)}</ul>}
      <p>知识核查 {pack.checkedAt} · BP 核查 2026-10-12。{pack.context.region === 'cn' && '机制属于国服参考假设。'}</p>
      <div className="draft-source-links">{candidate.sourceIds.map(id => { const source = sources.find(s => s.id === id); return source ? <a key={id} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a> : null; })}</div>
    </details>
  </article>;
}

export function RankedPage({ pack, pool, asOf, onPool }: { pack: KnowledgePack; pool: readonly PoolEntry[]; asOf: string; onPool: () => void }) {
  const [draft, setDraft] = useState(() => { try { return loadRankedDraft(localStorage, pack); } catch { return defaultRankedDraft(pack); } });
  const [history, setHistory] = useState<RankedDraft[]>([]);
  const [message, setMessage] = useState('');
  const [storageFailed, setStorageFailed] = useState(false);
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [mapPicker, setMapPicker] = useState(false);
  const [mapPreview, setMapPreview] = useState(false);
  const [scope, setScope] = useState<'featured' | 'all'>('all');
  const [targetIndex, setTargetIndex] = useState<number | undefined>();
  const map = pack.maps.find(m => m.id === draft.mapId)!;
  const slots = draftSlots(draft), next = nextDraftSlot(draft);
  const target = draft.format === 'turn-pick' ? next : slots.find(slot => slot.index === targetIndex && !draft.picks[slot.index]) ?? next;
  const advice = useMemo(() => recommendDraft({ draft, pool, asOf, ...(target ? { targetIndex: target.index } : {}) }, pack), [draft, pool, asOf, target?.index, pack]);
  useEffect(() => { try { localStorage.setItem(rankedKey(pack.context.region), JSON.stringify(draft)); setStorageFailed(false); } catch { setStorageFailed(true); } }, [draft, pack.context.region]);
  function act(action: DraftAction) {
    const result = updateDraft(draft, action, pack);
    if (result.status === 'blocked') { setMessage(result.message); return; }
    setHistory(current => [...current.slice(-19), draft]); setDraft(result.draft); setTargetIndex(undefined);
    const cleared = draft.picks.filter(Boolean).length - result.draft.picks.filter(Boolean).length;
    setMessage(cleared > 0 ? `已调整状态，清除了${cleared}个后续或原有选人；可撤销恢复。` : action.type === 'start' ? '已进入选人；未填写的禁用位视作未知或未禁用，可返回补录。' : '本局 BP 已更新并保存在本机。');
  }
  function choose(id: string | null) {
    if (!picker) return;
    act(picker.kind === 'plan' ? { type: 'setup', plannedId: id } : picker.kind === 'ban' ? { type: 'ban', side: picker.side, slot: picker.index, id } : { type: 'pick', index: picker.index, id });
    setPicker(null);
  }
  const featured = rankedFeaturedMaps(pack);
  const list = (scope === 'featured' ? featured : pack.maps).filter(m => m.modeId === map.modeId);
  const plan = pack.brawlers.find(b => b.id === draft.plannedId);
  const complete = draft.picks.every(Boolean);
  return <>
    <section className="intro team-intro"><div><p className="eyebrow">排位赛 · Ban / Pick</p><h1>看清对手，<span>选好下一手。</span></h1><p className="description">记录禁用与双方阵容。地图、选位和条件性反制，一起看。</p></div>
      <div className="intro-preview"><GameImage src={modeImageUrl(MODE_ART[map.modeId].id)} className="mode-art" eager /><div><strong>{pack.context.region === 'cn' ? '国服 BP 参考' : '国际服 BP 参考'}</strong><span>{map.name}</span><small>{draft.format === 'turn-pick' ? '六手轮流选人' : '同时选人分析'}</small></div></div></section>
    {pack.context.region === 'cn' && <ChinaReferenceNotice pack={pack} />}
    <div className="draft-workspace">
      <div className="draft-board-column">
        <section className="panel draft-setup"><div className="panel-heading"><h2><span className="step-number">01</span> 地图与选位</h2><span className="badge">{pack.context.region === 'cn' ? '国服参考' : '国际服'}</span></div>
          <div className="draft-map"><button className="selected-map-preview" aria-label={'放大查看' + map.name + '地图'} onClick={() => setMapPreview(true)}><GameImage src={mapImageUrl(map.id)} alt={map.name + '地图俯视图'} className="map-art" eager /><span>点击放大</span></button>
            <div><span className="map-mode-label">{pack.modes.find(m => m.id === map.modeId)?.name}</span><h3>{map.name}</h3><p className="canonical-name">{GLOBAL_REFERENCE_PACK.maps.find(m => m.id === map.id)?.name} · ID {map.id}</p><button className="yellow-button" onClick={() => setMapPicker(true)}>选择本局地图</button>
              <div className="map-feature-tags">{map.profile?.tags.slice(0, 5).map(tag => <span key={tag}>{tag}</span>)}</div><p className="small">{map.profile?.composition}</p></div></div>
          <div className="draft-map-selector"><ModePicker rankedOnly pack={pack} selected={map.modeId} onChange={id => { const m = pack.maps.find(m => m.modeId === id)!; setScope('all'); act({ type: 'setup', mapId: m.id }); }} />
            <div className="segmented" role="group" aria-label="地图范围"><button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>完整内置库</button><button aria-pressed={scope === 'featured'} onClick={() => setScope('featured')}>公告排位精选</button></div>
            <p className="muted small">{list.length}张可选{pack.modes.find(m => m.id === map.modeId)?.name}地图。公告精选是两季增补的已匹配布局，同名版本分别保留；{pack.context.region === 'global' && 'Quick Travel尚无内置布局；'}完整当前排位池尚待核验，请按本局客户端选图。<a href={RANKED_MAP_SOURCES[pack.context.region].url} target="_blank" rel="noreferrer">核对公告 ↗</a></p></div>
          {list.length === 0 && <p className="small">公告精选未匹配此模式的布局。<button onClick={() => setScope('all')}>切换完整内置库</button></p>}
          <div className="draft-settings-grid"><label>本局规则<select value={draft.format} onChange={e => act({ type: 'setup', format: e.target.value as RankedFormat })}>{Object.entries(RANKED_FORMATS).map(([id, f]) => <option key={id} value={id}>{f.title}</option>)}</select></label>
            <label>你是我方第几位选人<select value={draft.mySlot} onChange={e => act({ type: 'setup', mySlot: Number(e.target.value) as 1 | 2 | 3 })}>{[1, 2, 3].map(i => <option key={i} value={i}>我方第{i}位</option>)}</select></label></div>
          <p className="muted small">{RANKED_FORMATS[draft.format].note} <a href={RANKED_RULE_SOURCE.url} target="_blank" rel="noreferrer">官方分段说明 ↗</a></p>
          {draft.format === 'turn-pick' && <div className="draft-first"><span>谁先选？</span><div className="segmented"><button aria-pressed={draft.firstSide === 'ally'} onClick={() => act({ type: 'setup', firstSide: 'ally' })}>我方先选</button><button aria-pressed={draft.firstSide === 'enemy'} onClick={() => act({ type: 'setup', firstSide: 'enemy' })}>对方先选</button></div><strong>你在第{slots.find(s => s.side === 'ally' && s.teamSlot === draft.mySlot)!.index + 1}手{draft.firstSide === 'enemy' && draft.mySlot === 3 ? ' · 全局末选' : ''}</strong></div>}
          <p className="muted small">更改地图、规则或先手方会重置选人；更改规则还会清空禁用。可撤销恢复。</p>
          <label className="draft-pool-option"><input type="checkbox" checked={draft.useMyPool} onChange={e => act({ type: 'setup', useMyPool: e.target.checked })} />只在我的选位，推荐可用英雄池内的英雄（{pool.length}位）</label><button className="draft-detail-toggle" onClick={onPool}>管理我的英雄池与熟练度 ↗</button>
          <p className="muted small">默认使用{pack.brawlers.length}位参考英雄；等级和当季临时满级试用资格请按客户端确认。填写队友和对方时始终使用完整参考库。</p>
        </section>
        <section className="panel draft-board" aria-labelledby="draft-board-title"><div className="panel-heading"><h2 id="draft-board-title"><span className="step-number">02</span> 本局禁选板</h2><span className="badge">{draft.phase === 'ban' ? '禁用阶段' : complete ? '阵容已齐' : '选人阶段'}</span></div>
          {draft.format !== 'all-pick' && <><div className="draft-plan"><span>计划英雄（用于保护性禁用）</span><button onClick={() => setPicker({ kind: 'plan' })}>{plan && <GameImage src={brawlerImageUrl(plan.id)} className="draft-small-avatar" />}{plan?.name ?? '选择计划英雄'}</button></div>
            <div className="draft-ban-rows">{(['ally', 'enemy'] as const).map(side => <div key={side} className={'draft-ban-row ' + side}><strong>{sideName(side)}禁用</strong>{draft.bans[side].map((id, i) => { const b = pack.brawlers.find(b => b.id === id); return <button key={i} disabled={draft.phase !== 'ban'} aria-label={`${sideName(side)}禁用${i + 1} · ${b?.name ?? '未填写'}`} onClick={() => setPicker({ kind: 'ban', side, index: i })}>{b ? <GameImage src={brawlerImageUrl(b.id)} className="draft-small-avatar" /> : <span className="draft-ban-empty">×</span>}<span>{b?.name ?? '未填写'}</span></button>; })}</div>)}</div><p className="muted small">同队禁用不重复，双方可盲禁同一英雄。空位表示未知或未禁用，请尽量补齐已知禁用。</p></>}
          {draft.phase === 'ban' ? <button className="yellow-button draft-start" onClick={() => act({ type: 'start' })}>禁用已记录，进入选人</button> : <>
            <div className="draft-turn-status" role="status">{complete ? '六位英雄已记录，查看阵容风险与条件。' : target ? `${draft.format === 'turn-pick' ? '现在记录第' + (target.index + 1) + '手：' : '正在分析：'}${sideName(target.side)}${target.teamSlot}号${target.side === 'ally' && target.teamSlot === draft.mySlot ? ' · 轮到你' : ''}` : '你的位置已填写，可以继续记录其他已知英雄。'}</div>
            {draft.format === 'turn-pick' && <ol className="draft-timeline" aria-label="六手选人顺序">{slots.map(slot => <li key={slot.index} className={slot.side + (next?.index === slot.index ? ' current' : '')}>{slot.index + 1} {sideName(slot.side)}{slot.teamSlot}{draft.picks[slot.index] ? ' ✓' : ''}</li>)}</ol>}
            <div className="draft-team-rows">{(['ally', 'enemy'] as const).map(side => <div className={'draft-team ' + side} key={side}><h3>{sideName(side)}阵容</h3><div className="draft-pick-row">{slots.filter(s => s.side === side).map(slot => { const b = pack.brawlers.find(b => b.id === draft.picks[slot.index]); const blocked = draft.format === 'turn-pick' && next && slot.index > next.index; return <button key={slot.index} className={'draft-pick-slot' + (target?.index === slot.index ? ' current' : '')} disabled={Boolean(blocked)}
                aria-label={`${draft.format === 'turn-pick' ? '第' + (slot.index + 1) + '手 · ' : ''}${sideName(side)}${slot.teamSlot}号 · ${b?.name ?? '选择英雄'}`} onClick={() => setPicker({ kind: 'pick', index: slot.index })}><small>{draft.format === 'turn-pick' ? '第' + (slot.index + 1) + '手' : '位置' + slot.teamSlot}{side === 'ally' && slot.teamSlot === draft.mySlot ? ' · 你' : ''}</small>{b ? <GameImage src={brawlerImageUrl(b.id)} className="draft-avatar" /> : <span className="draft-pick-empty">＋</span>}<strong>{b?.name ?? (blocked ? '等待前一手' : '选择英雄')}</strong></button>; })}</div></div>)}</div>
            {draft.format !== 'turn-pick' && <label className="draft-target-select">分析哪个未选位置？<select value={target?.index ?? ''} onChange={e => setTargetIndex(Number(e.target.value))}><option value="" disabled>无未选目标</option>{slots.filter(s => !draft.picks[s.index]).map(s => <option key={s.index} value={s.index}>{sideName(s.side)}{s.teamSlot}号</option>)}</select></label>}
          </>}
          <div className="draft-actions"><button disabled={!history.length} onClick={() => { const previous = history.at(-1)!; setDraft(previous); setHistory(current => current.slice(0, -1)); setTargetIndex(undefined); setMessage('已撤销一步。'); }}>撤销一步</button>{draft.phase === 'pick' && draft.format !== 'all-pick' && <button onClick={() => act({ type: 'return-bans' })}>返回禁用（清空选人）</button>}<button onClick={() => act({ type: 'reset' })}>重开本局</button></div>
          <p className="draft-message" role="status" aria-live="polite">{message || '本局会自动保存在本机，国服与国际服草稿分别保存。'}</p>{storageFailed && <p className="storage-warning" role="alert">本地保存失败；此页仍可使用，刷新后可能丢失本局。</p>}
        </section>
      </div>
      <section className="draft-advice" aria-labelledby="draft-advice-title"><div className="results-heading"><h2 id="draft-advice-title" tabIndex={-1}><span className="step-number">03</span> {draft.phase === 'ban' ? '先考虑禁谁' : complete ? '最终阵容检查' : target?.side === 'enemy' ? '对方这一手可考虑' : '下一手这样选'}</h2></div>
        <p className="draft-advice-note">{draft.phase === 'ban' ? '结合地图、先后手与计划英雄排序；建议需要你自行确认后填入。' : draft.format !== 'turn-pick' ? '同时选人中，只使用你实际看到的阵容信息。' : target?.index === 5 ? '末选：优先应对已知阵容，检查队友缺口。' : '提前选人：兼顾地图、已知对手与后续被反制的风险。'}</p>
        {advice.status === 'blocked' ? <div className="empty-state" role="alert"><h3>暂不能分析</h3><p>{advice.message}</p></div> : <>
          {advice.risks.length > 0 && <div className="draft-risk"><strong>我方阵容提醒</strong><ul>{advice.risks.map(r => <li key={r}>{r}</li>)}</ul></div>}
          {(draft.phase === 'ban' ? advice.bans : advice.candidates).map(candidate => <AdviceCard key={draft.phase + candidate.brawler.id + ':' + draft.picks.join(',')} candidate={candidate} side={target?.side ?? 'enemy'} phase={draft.phase} pack={pack} simultaneous={draft.format !== 'turn-pick'} disabled={draft.phase === 'ban' && !draft.bans.ally.includes(null)} onPick={() => {
            if (draft.phase === 'ban') { const index = draft.bans.ally.indexOf(null); if (index < 0) { setMessage('我方三个禁用已填满，可点击已有禁用位修改。'); return; } act({ type: 'ban', side: 'ally', slot: index, id: candidate.brawler.id }); }
            else if (target) act({ type: 'pick', index: target.index, id: candidate.brawler.id });
          }} />)}
          {draft.phase === 'pick' && advice.candidates.length === 0 && <div className="empty-state"><h3>{complete ? '本局阵容已齐' : '当前没有可推荐的英雄'}</h3><p>{complete ? '点击已选位置可修改，撤销可恢复上一手。' : '检查个人英雄池，或在双方阵容板继续登记其他已知位置。'}</p></div>}
          <details className="coverage draft-coverage"><summary>推荐依据与适用边界</summary>{advice.warnings.map(warning => <p key={warning}>{warning}</p>)}<p>BP {RANKED_VERSION} · 引擎 {advice.context.engineVersion} · 评估{advice.evaluatedCount}位当前可选候选；规则与知识需在2026-11-10前复核。</p><p>当前识别射程压制、隔墙压力、位移进场、穿透召唤、近身弹药威慑、拆墙、弹射以及柯莱特、格尔、科斯莫的有限机制情景。未识别关系不代表没有克制。</p><p>对方回应最多展示三种单英雄情景，未模拟完整多手博弈或估计真实选择概率。</p></details>
        </>}
      </section>
    </div>
    <a className="mobile-results-link" href="#draft-advice-title" onClick={event => { event.preventDefault(); const heading = document.getElementById('draft-advice-title'); heading?.scrollIntoView({ block: 'start' }); heading?.focus({ preventScroll: true }); }}>查看本手建议</a>
    {picker && <HeroPicker pack={pack} draft={draft} target={picker} onChoose={choose} onClose={() => setPicker(null)} />}
    {mapPicker && <MapPicker maps={[...list]} selected={map.id} onChoose={id => act({ type: 'setup', mapId: id })} onClose={() => setMapPicker(false)} />}
    {mapPreview && <MapViewer map={map} region={pack.context.region} onClose={() => setMapPreview(false)} />}
  </>;
}
