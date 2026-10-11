import { useState } from 'react';
import {
  CN_MAP_CATALOG, CN_REFERENCE_PACK, CN_UPDATE_NOTES, RECOMMENDATION_MODE_IDS, GLOBAL_MAP_CATALOG, GLOBAL_REFERENCE_PACK, GLOBAL_UPDATE_NOTES, MAP_TEAM_RESEARCH,
  REGION_RELEASES, TEAM_RESEARCH_LIMITS, findCatalogMaps, findChinaCatalogMaps,
  type CatalogMap, type KnowledgePack, type MapTeamResearch, type Region,
} from '@bp-helper/domain';
import { chinesePresentation, externalReferenceId, externalReferenceName } from './presentation';
import { GameImage, MapViewer, MODE_ART, brawlerImageUrl, mapImageUrl, modeImageUrl, type MapView } from './GameArt';

const pack = chinesePresentation(GLOBAL_REFERENCE_PACK);
const modeName = (id: string) => {
  const mode = GLOBAL_MAP_CATALOG.modes.find(item => item.id === id)!;
  return mode.chineseName ?? mode.name;
};
const referenceIds = (research: MapTeamResearch) => research.observedTeam.map(name => GLOBAL_REFERENCE_PACK.brawlers.find(brawler => brawler.name === name)?.id);

export function TeamReference({ research, onTry }: { research: MapTeamResearch; onTry: ((ids: string[]) => void) | undefined }) {
  const ids = referenceIds(research);
  const supported = ids.every((id): id is string => Boolean(id));
  return <article className="research-card">
    <p className="eyebrow">外部名单参考 · 国际服 · {research.checkedAt} 查看</p>
    <h3>{research.observedTeam.map((name, index) => pack.brawlers.find(brawler => brawler.id === ids[index])?.name ?? externalReferenceName(name)).join(' / ')}</h3>
    <div className="reference-members">{research.observedTeam.map((name, index) => {
      const id = ids[index] ?? externalReferenceId(name);
      return id ? <GameImage key={name} src={brawlerImageUrl(id)} alt={externalReferenceName(name) + '头像'} className="avatar-art" /> : null;
    })}</div>
    <p className="canonical-name" lang="en">{research.observedTeam.join(' / ')}</p>
    <p>来源页面出现过的一个合法三人名单，可固定后查看本项目的布局匹配与风险。</p>
    <p className="reference-freshness">{research.refreshStatus === 'not-refreshed' ? '本次未成功取得新页面，保留旧记录，仅作历史参考。' : `查得页面标题月份 ${research.displayedMonth}；统计窗口与当前补丁仍未确认${research.displayedMonth && research.displayedMonth < '2026-09' ? '，只作较早记录参考' : ''}。`}</p>
    <p className="muted small">按地图名称关联，未确认原站对应布局 ID；同名地图可能有不同布局。名单未经过本项目实战验证，未核验时段与补丁。</p>
    <a href={research.url} target="_blank" rel="noreferrer">查看 {research.mapName} 原始阵容页 ↗</a>
    {onTry && supported ? <button className="reference-action" onClick={() => onTry(ids)}>将这三位标为可用并固定试算</button>
      : <p className="muted small">{supported ? '可在阵容推荐中按本局地形试算。' : '含评分池尚未覆盖的英雄，暂不能在本项目试算；可结合客户端参考。'}</p>}
    <details><summary>为什么这里没有显示三人胜率？</summary><p className="muted small">{TEAM_RESEARCH_LIMITS}</p><p className="muted small">这里只人工记录少量名单事实，未转载统计表或获得整库使用许可。</p></details>
  </article>;
}

export function RegionStatus({ region }: { region: Region }) {
  const release = REGION_RELEASES[region];
  return <details className="region-status"><summary><strong>{region === 'cn' ? '国服' : '国际服'} · {release.season}</strong><span>版本与来源说明</span></summary>
    <p>{release.seasonStatus}。{release.note}</p>
      <div className="source-links-inline">{release.sources.map((url, index) => <a href={url} key={url} target="_blank" rel="noreferrer">{region === 'cn' ? index === 0 ? '国服官方入驻商店' : '国服官方网站' : index === 0 ? '官方商店更新信息' : '更新与平衡公告'} ↗</a>)}</div>
  </details>;
}

export function ChinaKnowledge() {
  return <section className="china-knowledge" aria-label="国服独立资料"><h2>国服独立公告与后续核验</h2><p className="muted">参考版已支持选地图、内置特点、英雄池与固定队友补位。完整现役目录、技能差异与平衡数据继续按国服独立核验。</p>
    <div className="update-grid">{CN_UPDATE_NOTES.map(item => <article className="source-card" key={item.title}><h3>{item.title}</h3><p>{item.body}</p></article>)}</div>
    <p><a href="https://www.taptap.cn/app/192705" target="_blank" rel="noreferrer">查看腾讯官方入驻的国服更新记录 ↗</a></p>
    <p className="muted small">账号API用于玩家信息；地图与攻略知识可独立建设。未确认第三方国服查询服务的上游、权限与稳定性前，不把它接成自动账号读取。</p></section>;
}

export function ChinaReferenceNotice({ pack }: { pack: KnowledgePack }) {
  const basis = pack.referenceBasis;
  if (!basis) return null;
  return <aside className="cn-reference-notice" id="cn-reference-basis" aria-label="国服参考版本说明">
    <strong>国服参考版 · 缺失资料按国际服前一版估算</strong>
    <p>已支持 {pack.modes.length} 个模式（3v3、5v5与车轮擂台赛）、{pack.maps.length} 张地图分析和 {pack.brawlers.length} 位参考英雄。国服公告优先，选图即可安排阵容；两服的英雄池和固定英雄分别保存。</p>
    <details><summary>参考依据与适用范围</summary><p>{basis.note}</p><p>前一批内容：{basis.baselineTitle}。参考分用于布局与能力匹配，不代表国服胜率或完整当前强度。</p>
      <div className="source-links-inline"><a href={basis.baselineUrl} target="_blank" rel="noreferrer">前一批国际服公告 ↗</a><a href={basis.latestUrl} target="_blank" rel="noreferrer">最新国际服公告 ↗</a></div><ChinaKnowledge />
    </details>
  </aside>;
}

export function MapLibrary({ region, onChoose }: { region: Region; onChoose: (map: CatalogMap) => void }) {
  const catalog = region === 'cn' ? CN_MAP_CATALOG : GLOBAL_MAP_CATALOG;
  const pack = chinesePresentation(region === 'cn' ? CN_REFERENCE_PACK : GLOBAL_REFERENCE_PACK);
  const [query, setQuery] = useState('');
  const [modeId, setModeId] = useState('');
  const [availability, setAvailability] = useState<'source-enabled' | 'directory-only' | ''>('source-enabled');
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<MapView | null>(null);
  const maps = (region === 'cn' ? findChinaCatalogMaps : findCatalogMaps)(query, modeId || undefined, availability || undefined);
  const pages = Math.max(1, Math.ceil(maps.length / 24));
  const selectedPage = Math.min(page, pages - 1);
  const enabledCount = catalog.maps.filter(map => map.availability === 'source-enabled').length;
  const directoryCount = catalog.maps.length - enabledCount;
  const representedModes = catalog.modes.filter(mode => catalog.maps.some(map => map.modeId === mode.id));
  return <section className="library-view" aria-labelledby="library-title">
    <div className="intro"><p className="eyebrow">模式 / 地图 / 更新 / 阵容来源</p><h1 id="library-title">找到地图，<span className="library-title-tail">准备这一局。</span></h1>
      <p className="description">先确认服务器和模式，再核对布局与阵容资料。目录、原创组合规则和第三方统计都有各自的覆盖范围。</p></div>
    <RegionStatus region={region} />
    {region === 'cn' && <ChinaReferenceNotice pack={pack} />}
    <>
      <div className="catalog-stats"><article><strong>{enabledCount}</strong><span>{region === 'cn' ? '来自国际服目录的候选地图' : 'API 标为未停用的地图'}</span></article><article><strong>{representedModes.length} / {catalog.modes.length}</strong><span>有地图的模式 / 已登记模式</span></article><article><strong>{pack.maps.length}</strong><span>可按对应赛制试算的地图</span></article></div>
      <div className="notice compact"><strong>核查 {catalog.checkedAt}，今日轮换未确认。</strong><span>{region === 'cn' ? '按前一批内容筛除最新国际服公告新增地图与捉迷藏，其余目录是借用来源的参考候选，未证明国服全部开放或布局完全相同。' : 'API 活动列表为空，且没有有效最近开放时间。未停用标记不代表今天开放；'}另有 {directoryCount} 个仅网页收录的条目待核验。现支持8个3v3、2个5v5及车轮擂台赛；其他限时、多人及PvE玩法保留目录浏览。</span></div>
      <div className="library-mode-shortcuts" role="group" aria-label="常用模式筛选"><button aria-pressed={modeId === ''} onClick={() => { setModeId(''); setPage(0); }}>全部模式</button>{pack.modes.map(mode => <button key={mode.id} aria-pressed={modeId === MODE_ART[mode.id].id} onClick={() => { setModeId(MODE_ART[mode.id].id); setPage(0); }}><GameImage src={modeImageUrl(MODE_ART[mode.id].id)} className="mode-art" eager />{mode.name}</button>)}</div>
      <div className="catalog-filters"><div className="field"><label htmlFor="map-search">搜索地图</label><input id="map-search" type="search" placeholder="中文名、英文名或地图 ID" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} /></div>
        <div className="field"><label htmlFor="catalog-mode">按模式查看</label><select id="catalog-mode" value={modeId} onChange={event => { setModeId(event.target.value); setPage(0); }}><option value="">全部模式（含历史登记）</option>{catalog.modes.map(mode => <option key={mode.id} value={mode.id}>{mode.chineseName ?? mode.name} · {mode.id}</option>)}</select></div>
        <div className="field"><label htmlFor="catalog-status">来源状态</label><select id="catalog-status" value={availability} onChange={event => { setAvailability(event.target.value as typeof availability); setPage(0); }}><option value="source-enabled">{region === 'cn' ? '参考候选' : 'API 未停用'} · {enabledCount}</option><option value="directory-only">仅网页收录 · 待核验 {directoryCount}</option><option value="">全部收录 · {catalog.maps.length}</option></select></div></div>
      <p className="muted small" role="status" aria-live="polite">找到 {maps.length} 张地图 · 第 {selectedPage + 1} / {pages} 页 · 同名地图按 ID 分开</p>
      {maps.length === 0 ? <div className="empty-state"><h2>没有匹配的地图</h2><p>试试英文原名或地图 ID；部分历史模式没有本次目录中的未停用地图。</p><button onClick={() => { setQuery(''); setModeId(''); setAvailability('source-enabled'); setPage(0); }}>重置筛选</button></div>
        : <div className="map-grid">{maps.slice(selectedPage * 24, (selectedPage + 1) * 24).map(map => <article className="map-card" key={map.id}>
          <button className="catalog-map-preview" aria-label={'放大查看' + (map.chineseName ?? map.name) + '地图 ID ' + map.id} onClick={() => setPreview({ id: map.id, name: map.chineseName ?? map.name })}>
            <GameImage src={mapImageUrl(map.id)} alt={(map.chineseName ?? map.name) + '地图俯视图'} className="map-art" /><span>查看俯视图</span></button>
          <span className="map-mode-tag"><GameImage src={modeImageUrl(map.modeId)} className="mode-art" />{modeName(map.modeId)}</span><h2>{map.chineseName ?? map.name}</h2><p className="canonical-name" lang="en">{map.name}</p>
          <p className="muted small">ID {map.id} · {map.layoutVersion === null ? '布局版本待核验' : `来源布局版本 ${map.layoutVersion}`}</p>
          <p className="map-status">{map.availability === 'directory-only' ? '网页与 API 目录不一致，待核验' : region === 'cn' ? '国服参考候选 · 轮换与布局待实机确认' : 'API 标为未停用 · 今日开放待确认'}</p>
          <div className="map-actions"><a href={`https://brawlify.com/zh-cn/maps/${map.id}`} target="_blank" rel="noreferrer">{region === 'cn' ? '核对来源布局' : '核对地图'} ↗</a>{RECOMMENDATION_MODE_IDS[map.modeId] && pack.maps.some(item => item.id === map.id) ? <button onClick={() => onChoose(map)}>按本局试算</button> : <span className="muted small">此模式暂未支持组合评分</span>}</div>
        </article>)}</div>}
      <div className="pagination" aria-label="地图分页"><button disabled={selectedPage === 0} onClick={() => setPage(selectedPage - 1)}>上一页</button><span>{selectedPage + 1} / {pages}</span><button disabled={selectedPage + 1 >= pages} onClick={() => setPage(selectedPage + 1)}>下一页</button></div>
      <details className="mode-directory"><summary>全部模式目录与来源状态（{catalog.modes.length} 个 ID）</summary><ul>{catalog.modes.map(mode => <li key={mode.id}><button onClick={() => { setModeId(mode.id); setQuery(''); setAvailability(''); setPage(0); }}><GameImage src={modeImageUrl(mode.id)} className="mode-art" />{mode.chineseName ?? mode.name}</button><span className="muted small">{mode.id} · {region === 'cn' && '国际服来源标记：'}{mode.sourceDisabled === null ? '模式接口未收录，待核验' : mode.sourceDisabled ? '模式接口标为停用' : '模式接口未停用'} · {catalog.maps.filter(map => map.modeId === mode.id).length} 张收录地图{region === 'cn' && ' · 国服适用性待确认'}</span></li>)}</ul></details>
      {region === 'global' ? <>
      <h2 className="section-title">已查询的地图阵容资料</h2><p className="muted small">核查 9 个地图页面。每页保留一个三人名单例子和原始链接；当前没有可核验的完整三人胜率。名单与原创评分分别展示。</p>
      <div className="research-grid">{MAP_TEAM_RESEARCH.map(research => <div key={research.url}><h3 className="research-map-name">{GLOBAL_MAP_CATALOG.maps.find(map => map.name.toLowerCase() === research.mapName.toLowerCase())?.chineseName ?? research.mapName}</h3><TeamReference research={research} onTry={undefined} /></div>)}</div>
      <h2 className="section-title">国际服更新摘要</h2><div className="source-guide">{GLOBAL_UPDATE_NOTES.map(note => <article key={note.title}><h3>{note.title}</h3><p>{note.body}</p></article>)}</div>
      </> : <p className="library-source-note">国服阵容由参考布局与基础能力生成，不导入国际服第三方胜率或榜单；国服独立公告见上方“参考依据与适用范围”。</p>}
      <p className="library-source-note">{region === 'cn' ? '参考目录借用' : '目录依据'} <a href="https://brawlapi.com/" target="_blank" rel="noreferrer">BrawlAPI 文档</a> 与 <a href={catalog.sources.directory} target="_blank" rel="noreferrer">Brawlify 中文目录</a>。俯视图由允许引用的 Brawlify CDN 提供，按核验过的地图 ID 加载，不代表本局轮换或国服布局。</p>
      {preview && <MapViewer map={preview} region={region} onClose={() => setPreview(null)} />}
    </>
  </section>;
}
