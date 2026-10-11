import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { GLOBAL_MAP_CATALOG, type ModeId, type Region } from '@bp-helper/domain';
import index from '../public/assets/game/index.json';

const assetFiles: Readonly<Record<string, Readonly<Record<string, string>>>> = index;

const cdn = 'https://cdn.brawlify.com';
export const ASSET_USAGE_URL = 'https://github.com/Brawlify/CDN#notice';
export const ASSET_COUNTS = {
  brawlers: Object.keys(index.brawlers).length,
  modes: Object.keys(index['game-modes']).length,
  maps: Object.keys(index.maps).length,
};
export const MODE_ART: Readonly<Record<ModeId, { id: string; color: string; short: string }>> = {
  'gem-grab': { id: '48000000', color: '#9b48eb', short: '争夺宝石' },
  'brawl-ball': { id: '48000005', color: '#297cd2', short: '配合进球' },
  heist: { id: '48000002', color: '#ba467f', short: '突破金库' },
  bounty: { id: '48000003', color: '#176f9c', short: '争取星数' },
  'hot-zone': { id: '48000017', color: '#ba483e', short: '持续占区' },
  knockout: { id: '48000020', color: '#ad6327', short: '协作淘汰' },
  'brawl-hockey': { id: '48000045', color: '#147dac', short: '争球与封堵' },
  wipeout: { id: '48000025', color: '#bf4d52', short: '安全输出得分' },
  'brawl-ball-5v5': { id: '48000032', color: '#287fbb', short: '五人推进回防' },
  'knockout-5v5': { id: '48000035', color: '#b26932', short: '五人回合淘汰' },
  duels: { id: '48000024', color: '#b64a39', short: '三位依次出场' },
};

function assetUrl(kind: string, id: string, remoteFolder: string): string {
  const local = assetFiles[kind]?.[id];
  return local ? '/' + local : `${cdn}/${kind}/${remoteFolder}/${id}.png`;
}
export const brawlerImageUrl = (id: string): string | null => assetFiles['unavailable-brawlers']?.[id] ? null : assetUrl('brawlers', id, 'borderless');
export function modeImageUrl(id: string): string | null {
  if (!GLOBAL_MAP_CATALOG.modes.some(mode => mode.id === id && mode.sourceDisabled !== null)) return null;
  return assetUrl('game-modes', id, 'regular');
}
export function mapImageUrl(id: string): string | null {
  // Directory-only entries have no independently checked API image identity.
  return GLOBAL_MAP_CATALOG.maps.some(map => map.id === id && map.availability === 'source-enabled')
    ? assetUrl('maps', id, 'regular') : null;
}

function ImageState({ src, alt, className, eager }: { src: string | null; alt: string; className: string; eager: boolean }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(src ? 'loading' : 'failed');
  return <span className={'game-image ' + className} data-state={status}>
    {src && status !== 'failed' && <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
      onLoad={() => setStatus('ready')} onError={() => setStatus('failed')} />}
    {status !== 'ready' && <span className="image-status" aria-hidden={!alt || undefined} role={status === 'failed' && alt ? 'img' : undefined} aria-label={status === 'failed' && alt ? alt + '（图片暂不可用）' : undefined}>
      {status === 'loading' ? '加载图片…' : src ? '图片暂不可用' : '暂无核验图片'}
    </span>}
  </span>;
}
export function GameImage({ src, alt = '', className = '', eager = false }: { src: string | null; alt?: string; className?: string; eager?: boolean }) {
  return <ImageState key={src ?? 'missing'} src={src} alt={alt} className={className} eager={eager} />;
}

export function Modal({ title, onClose, children, className = '' }: { title: string; onClose: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current!;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previousOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);
  return <dialog ref={dialog} className={'game-dialog ' + className} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="dialog-heading"><h2 id={titleId}>{title}</h2><button onClick={onClose} autoFocus aria-label={'关闭' + title}>关闭</button></div>
    {children}
  </dialog>;
}

export interface MapView { id: string; name: string }
export function MapViewer({ map, onClose, region = 'global' }: { map: MapView; onClose: () => void; region?: Region }) {
  const [zoomed, setZoomed] = useState(false);
  const source = `https://brawlify.com/zh-cn/maps/${map.id}`;
  return <Modal title={map.name + ' · 地图俯视图'} onClose={onClose} className="map-viewer">
    <div className="viewer-toolbar"><span>{region === 'cn' ? '国服参考 · 借用国际服底图' : '国际服'} · ID {map.id}</span><button aria-pressed={zoomed} onClick={() => setZoomed(current => !current)}>{zoomed ? '适应窗口' : '放大查看细节'}</button></div>
    <div className={'viewer-stage ' + (zoomed ? 'zoomed' : '')}><GameImage src={mapImageUrl(map.id)} alt={map.name + '地图俯视图，ID ' + map.id} eager className="map-art" /></div>
    <p className="asset-caption">底图由 Brawlify CDN 提供，按来源地图 ID 对应；{region === 'cn' && '国服布局尚未实机核验，请确认与你本局一致。'}加载图不代表今日开放，请以本局客户端为准。<a href={source} target="_blank" rel="noreferrer">核对原站 ↗</a></p>
  </Modal>;
}
