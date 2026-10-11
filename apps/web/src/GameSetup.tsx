import { useState, type CSSProperties } from 'react';
import { GLOBAL_REFERENCE_PACK, isRankedMode, lineupLabel, type KnowledgePack, type MapKnowledge, type ModeId, type TerrainLevel } from '@bp-helper/domain';
import { GameImage, MapViewer, Modal, MODE_ART, mapImageUrl, modeImageUrl, type MapView } from './GameArt';
import type { Preferences } from './preferences';

const terrainNames = { openness: '开阔度', walls: '墙体', bushes: '草丛' } as const;
const terrainLevels = ['低', '中', '高'] as const;

export function ModePicker({ pack, selected, onChange, rankedOnly = false }: { pack: KnowledgePack; selected: ModeId; onChange: (id: ModeId) => void; rankedOnly?: boolean }) {
  return <div className="mode-picker" role="group" aria-label="游戏模式">{pack.modes.filter(mode => !rankedOnly || isRankedMode(mode.id)).map(mode => <button key={mode.id}
    className="mode-tile" aria-pressed={selected === mode.id} onClick={() => onChange(mode.id)} style={{ '--mode-color': MODE_ART[mode.id].color } as CSSProperties}>
    <GameImage src={modeImageUrl(MODE_ART[mode.id].id)} className="mode-art" eager />
    <span><strong>{mode.name}</strong><small>{rankedOnly ? MODE_ART[mode.id].short : mode.id === 'duels' ? lineupLabel(mode.id) : lineupLabel(mode.id) + ' · ' + MODE_ART[mode.id].short}</small></span>
  </button>)}</div>;
}

export function MapPicker({ maps, selected, onChoose, onClose }: { maps: MapKnowledge[]; selected: string; onChoose: (id: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const filtered = maps.filter(map => `${map.name} ${map.id} ${GLOBAL_REFERENCE_PACK.maps.find(original => original.id === map.id)?.name}`.toLocaleLowerCase('en-US').includes(query.trim().toLocaleLowerCase('en-US')));
  return <Modal title="选择这一局的地图" onClose={onClose} className="map-picker-dialog">
    <label className="search-label" htmlFor="match-map-search">搜索地图名称或 ID</label>
    <input id="match-map-search" type="search" placeholder="中文名、英文名或地图 ID" value={query} onChange={event => setQuery(event.target.value)} />
    <p className="muted small" role="status">{filtered.length} 张地图 · 图片按 ID 对应，同名布局分别展示</p>
    <div className="picker-map-grid">{filtered.map(map => <button className="picker-map" key={map.id} aria-pressed={selected === map.id}
      onClick={() => { onChoose(map.id); onClose(); }}>
      <GameImage src={mapImageUrl(map.id)} alt={map.name + '地图俯视图'} className="map-art" />
      <strong>{map.name}</strong><small>ID {map.id}</small><span>{selected === map.id ? '本局地图' : '选择此图'}</span>
    </button>)}</div>
    {filtered.length === 0 && <div className="empty-state"><h3>没有找到这张地图</h3><p>试试英文原名或地图 ID。</p><button onClick={() => setQuery('')}>清空搜索</button></div>}
  </Modal>;
}

export function GameSetup({ pack, preferences, onChooseMap, onTerrain, onConfirm, onResetTerrain }: {
  pack: KnowledgePack; preferences: Preferences; onChooseMap: (id: string) => void;
  onTerrain: (key: keyof Preferences['terrain'], value: TerrainLevel) => void; onConfirm: () => void;
  onResetTerrain: () => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [preview, setPreview] = useState<MapView | null>(null);
  const maps = pack.maps.filter(map => map.modeId === preferences.modeId);
  const selectedMap = maps.find(map => map.id === preferences.mapId)!;
  const mode = pack.modes.find(mode => mode.id === preferences.modeId)!;
  const requiresReview = selectedMap.terrainReview === 'player-required';
  const profile = selectedMap.profile;
  return <section className="settings panel" aria-labelledby="settings-title">
    <div className="panel-heading"><h2 id="settings-title" tabIndex={-1}><span className="step-number">01</span> 看清这一局的地图</h2><span className="badge">{lineupLabel(mode.id)}</span></div>
    <div className="map-setup">
      <button className="selected-map-preview" aria-label={'放大查看' + selectedMap.name + '地图'} onClick={() => setPreview(selectedMap)}>
        <GameImage src={mapImageUrl(selectedMap.id)} alt={selectedMap.name + '地图俯视图'} className="map-art" eager /><span>点击放大</span>
      </button>
      <div className="map-conditions"><div className="selected-map-heading"><div><span className="map-mode-label">{mode.name}</span><h3>{selectedMap.name}</h3></div>
        <button className="yellow-button" onClick={() => setPickerOpen(true)}>换张地图</button></div>
        <p className="canonical-name" lang="en">{GLOBAL_REFERENCE_PACK.maps.find(map => map.id === selectedMap.id)?.name} · ID {selectedMap.id}</p>
        <p className="objective">{mode.objective}</p>
        {profile && <div className="map-feature-tags">{profile.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
        {profile && <p className="map-composition"><strong>配队方向</strong> {profile.composition}</p>}
        <details className="terrain-override"><summary>{preferences.terrainOverride ? '已启用自定义粗粒度条件' : '高级：本局布局不同，调整粗粒度条件'}</summary><p className="muted small">默认直接使用内置分析。调整仅覆盖开阔、墙体、草丛三项权重；下方格子统计仍属于来源布局，特殊机关和活动修改器需要另行核对。</p>
        <fieldset className="terrain"><legend>自定义条件</legend>
          <div className="terrain-grid">{(Object.keys(terrainNames) as (keyof typeof terrainNames)[]).map(key => <div key={key} role="group" aria-label={terrainNames[key]}>
            <span className="control-label">{terrainNames[key]}</span><div className="segmented">{terrainLevels.map((name, value) => <button key={name} aria-label={terrainNames[key] + name}
              aria-pressed={preferences.terrain[key] === value} onClick={() => onTerrain(key, value as TerrainLevel)}>{name}</button>)}</div>
          </div>)}</div>
          {requiresReview && <button className={'terrain-confirm ' + (preferences.terrainConfirmed ? 'confirmed' : 'yellow-button')}
            disabled={preferences.terrainConfirmed} onClick={onConfirm}>{preferences.terrainConfirmed ? '本局地形已确认' : '地形已核对，生成组合'}</button>}
        </fieldset>
        {preferences.terrainOverride && <button onClick={onResetTerrain}>恢复内置地图条件</button>}</details>
      </div>
    </div>
    {profile && <div className="map-analysis"><h3>这张图怎么配合</h3><ul>{profile.tactics.map(tactic => <li key={tactic}>{tactic}</li>)}</ul>
      <details><summary>布局统计、资料日期与分析边界</summary><dl className="map-metrics">
        <div><dt>草丛 / 连通片</dt><dd>{profile.bushesPercent}% / {profile.bushClusters}片</dd></div>
        <div><dt>最大草区占全部草丛</dt><dd>{profile.largestBushPercent}%</dd></div>
        <div><dt>可破坏 / 固定墙</dt><dd>{profile.breakableWallsPercent}% / {profile.permanentWallsPercent}%</dd></div>
        <div><dt>中区墙 / 草</dt><dd>{profile.centralWallsPercent}% / {profile.centralBushesPercent}%</dd></div>
        <div><dt>水面 / 狭窄通路</dt><dd>{profile.waterPercent}% / {profile.chokePercent}%</dd></div>
        <div><dt>最长水平或垂直通视</dt><dd>{profile.longestSightline}个布局格</dd></div>
        <div><dt>中段左 / 中 / 右可走比例</dt><dd>{profile.laneOpenness.join(' / ')}%</dd></div>
        {profile.zoneCount > 0 && <div><dt>热区中心标记</dt><dd>{profile.zoneCount}处</dd></div>}
      </dl><p className="muted small">来源生成 {profile.generatedAt.slice(0, 10)} · 核查 {pack.checkedAt}。由格子属性归纳，并非逐图职业攻略或完整游戏模拟；不模拟斜线视野、弹速、动态拆墙和所有机关。</p>
      {profile.unknownCodes.length > 0 && <p className="storage-warning small">特殊实体尚待解释：{profile.unknownCodes.join('、')}；分析保守中断其路径，请在客户端核对机关。</p>}</details>
    </div>}
    <p className="map-note">{pack.referenceBasis && '国服参考借用国际服布局与基础能力，请选择与你本局一致的地图。'}{requiresReview ? '此布局资料缺失，需要核验后使用。' : '选图即使用内置布局与能力分析生成阵容；今日轮换及本局修改器以客户端为准。'} <a href={selectedMap.referenceUrl} target="_blank" rel="noreferrer">核对来源布局 ↗</a></p>
    {pickerOpen && <MapPicker maps={maps} selected={selectedMap.id} onChoose={onChooseMap} onClose={() => setPickerOpen(false)} />}
    {preview && <MapViewer map={preview} region={pack.context.region} onClose={() => setPreview(null)} />}
  </section>;
}
