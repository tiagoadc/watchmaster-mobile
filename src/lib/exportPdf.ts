import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { formatCurrency } from './format';
import type { Watch } from '../types/watch';
import type { WishlistItem } from '../types/wishlist';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const PDF_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #F5F0E7;
    color: #F5F5F5;
    padding: 32px;
  }
  .header {
    border-bottom: 2px solid #A88B4A;
    padding-bottom: 20px;
    margin-bottom: 24px;
  }
  .title {
    font-family: 'Manrope', sans-serif;
    font-size: 28px;
    font-weight: 800;
    color: #A88B4A;
    margin-bottom: 6px;
    letter-spacing: 0.4px;
  }
  .subtitle { font-family: 'Inter', sans-serif; font-size: 13px; color: #5C584E; }
  .stats {
    display: flex;
    gap: 12px;
    margin-bottom: 28px;
    flex-wrap: wrap;
  }
  .stat {
    flex: 1;
    min-width: 120px;
    background: #E8DCC4;
    border: 1px solid rgba(13,40,24,0.15);
    border-radius: 12px;
    padding: 14px;
  }
  .stat-label { font-size: 11px; color: #5C584E; text-transform: uppercase; letter-spacing: 0.05em; }
  .stat-value { font-size: 18px; font-weight: 700; color: #A88B4A; margin-top: 4px; }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
  }
  .card {
    background: #F5F0E7;
    border: 1px solid rgba(13,40,24,0.15);
    border-radius: 14px;
    overflow: hidden;
    page-break-inside: avoid;
  }
  .card-img {
    width: 100%;
    height: 140px;
    object-fit: cover;
    background: #E8DCC4;
    display: block;
  }
  .card-body { padding: 12px 14px 14px; }
  .card-brand { font-size: 11px; color: #A88B4A; text-transform: uppercase; letter-spacing: 0.04em; }
  .card-model { font-size: 15px; font-weight: 600; margin-top: 2px; }
  .card-meta { font-size: 12px; color: #5C584E; margin-top: 6px; line-height: 1.5; }
  .footer {
    margin-top: 32px;
    padding-top: 16px;
    border-top: 1px solid rgba(13,40,24,0.15);
    font-size: 10px;
    color: #666;
    text-align: center;
  }
  .empty {
    text-align: center;
    color: #5C584E;
    padding: 40px 0;
    font-size: 14px;
  }
`;

function wrapHtml(body: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>${PDF_STYLES}</style>
</head>
<body>${body}</body>
</html>`;
}

function formatDate(): string {
  return new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const WISHLIST_STATUS_LABEL: Record<string, string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
};

export function buildCollectionPdfHtml(
  watches: Watch[],
  ownerName: string,
  stats: { totalValue: number; topBrand: string | null },
  wishlistItems: WishlistItem[] = [],
): string {
  const cards = watches
    .map((watch) => {
      const year = watch.year ? `Ano ${watch.year}` : null;
      const value =
        watch.value_cents && watch.price_is_public !== false
          ? formatCurrency(watch.value_cents)
          : watch.value_cents
            ? 'Valor privado'
            : null;
      const notes = watch.notes?.trim() ? escapeHtml(watch.notes.trim()) : null;
      const meta = [year, value, notes].filter(Boolean).join(' · ');

      const imageBlock = watch.image_url
        ? `<img class="card-img" src="${escapeHtml(watch.image_url)}" alt="" />`
        : `<div class="card-img" style="display:flex;align-items:center;justify-content:center;font-size:32px;">⌚</div>`;

      return `
        <div class="card">
          ${imageBlock}
          <div class="card-body">
            <div class="card-brand">${escapeHtml(watch.brand)}</div>
            <div class="card-model">${escapeHtml(watch.model)}</div>
            ${meta ? `<div class="card-meta">${meta}</div>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const wishlistCards = wishlistItems
    .map((item) => {
      const imageBlock = item.image_url
        ? `<img class="card-img" src="${escapeHtml(item.image_url)}" alt="" />`
        : `<div class="card-img" style="display:flex;align-items:center;justify-content:center;font-size:32px;">💛</div>`;

      return `
        <div class="card">
          ${imageBlock}
          <div class="card-body">
            <div class="card-brand">${escapeHtml(item.brand)}</div>
            <div class="card-model">${escapeHtml(item.model)}</div>
          </div>
        </div>
      `;
    })
    .join('');

  const body = `
    <div class="header">
      <div class="title">Minha Coleção</div>
      <div class="subtitle">${escapeHtml(ownerName)} · Gerado em ${formatDate()}</div>
    </div>
    <div class="stats">
      <div class="stat">
        <div class="stat-label">Peças</div>
        <div class="stat-value">${watches.length}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Valor total</div>
        <div class="stat-value">${stats.totalValue > 0 ? formatCurrency(stats.totalValue) : '—'}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Top marca</div>
        <div class="stat-value" style="font-size:14px;color:#F5F5F5;">${escapeHtml(stats.topBrand ?? '—')}</div>
      </div>
    </div>
    ${
      watches.length === 0
        ? '<p class="empty">Nenhum relógio na coleção.</p>'
        : `<div class="grid">${cards}</div>`
    }
    ${
      wishlistItems.length > 0
        ? `
      <div class="header" style="margin-top:28px;">
        <div class="title" style="font-size:22px;">Wishlist</div>
        <div class="subtitle">Foto, marca e modelo dos itens desejados</div>
      </div>
      <div class="grid">${wishlistCards}</div>
    `
        : ''
    }
    <div class="footer">Watch Collector · Cofre digital de alta relojoaria</div>
  `;

  return wrapHtml(body);
}

export function buildWishlistPdfHtml(
  items: WishlistItem[],
  ownerName: string,
  stats: { pendingCount: number; topBrand: string | null },
): string {
  const cards = items
    .map((item) => {
      const reference = item.reference?.trim()
        ? `Ref. ${escapeHtml(item.reference.trim())}`
        : null;
      const status = item.submission_status
        ? WISHLIST_STATUS_LABEL[item.submission_status] ?? item.submission_status
        : null;
      const meta = [reference, status].filter(Boolean).join(' · ');

      const imageBlock = item.image_url
        ? `<img class="card-img" src="${escapeHtml(item.image_url)}" alt="" />`
        : `<div class="card-img" style="display:flex;align-items:center;justify-content:center;font-size:32px;">💛</div>`;

      return `
        <div class="card">
          ${imageBlock}
          <div class="card-body">
            <div class="card-brand">${escapeHtml(item.brand)}</div>
            <div class="card-model">${escapeHtml(item.model)}</div>
            ${meta ? `<div class="card-meta">${meta}</div>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  const body = `
    <div class="header">
      <div class="title">Lista de Desejos</div>
      <div class="subtitle">${escapeHtml(ownerName)} · Gerado em ${formatDate()}</div>
    </div>
    <div class="stats">
      <div class="stat">
        <div class="stat-label">Na lista</div>
        <div class="stat-value">${items.length}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Pendentes</div>
        <div class="stat-value">${stats.pendingCount}</div>
      </div>
      <div class="stat">
        <div class="stat-label">Top marca</div>
        <div class="stat-value" style="font-size:14px;color:#F5F5F5;">${escapeHtml(stats.topBrand ?? '—')}</div>
      </div>
    </div>
    ${
      items.length === 0
        ? '<p class="empty">Nenhum item na wishlist.</p>'
        : `<div class="grid">${cards}</div>`
    }
    <div class="footer">Watch Collector · Lista de desejos do colecionador</div>
  `;

  return wrapHtml(body);
}

export async function sharePdfFromHtml(html: string, dialogTitle: string): Promise<void> {
  const { uri } = await Print.printToFileAsync({ html });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle,
      UTI: 'com.adobe.pdf',
    });
    return;
  }

  await Print.printAsync({ html });
}
