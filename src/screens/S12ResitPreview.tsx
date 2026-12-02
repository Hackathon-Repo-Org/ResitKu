// TASK-041 · S12 Sales resit preview (FEAT-017, REQ-038, UC-015).
// Shows business name, date, number, item, total, "Resit ini bukan e-Invois".
// Kongsi (Web Share where supported) or Muat turun (download PNG) as fallback.
// No auto-send, no public link, no buyer details.

import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getSale, type SaleRow } from '../api/sales';
import { buildResitData, renderResitPng, shareOrDownload, type ResitData } from '../api/resit';
import { t } from '../i18n';
import { Button } from '../components/Button';
import { ErrorState } from '../components/states';
import { Icon } from '../components/Icon';

export function S12ResitPreview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [sale, setSale] = useState<SaleRow | null>(null);
  const [data, setData] = useState<ResitData | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!id) return;
    getSale(id).then((r) => {
      if (cancelled) return;
      if (!r.ok) {
        setError(true);
        return;
      }
      setSale(r.data);
      buildResitData(r.data).then((d) => {
        if (cancelled || !d.ok) return;
        setData(d.data);
        renderResitPng(d.data, t('footer.notEinvoice')).then((b) => {
          if (cancelled) return;
          setBlob(b);
          setBlobUrl(URL.createObjectURL(b));
        });
      });
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="stack">
        <h1 className="screen-title">{t('title.resit')}</h1>
        <ErrorState onRetry={() => window.location.reload()} />
      </div>
    );
  }

  return (
    <div className="stack">
      <h1 className="screen-title">{t('title.resit')}</h1>

      {blobUrl ? (
        <div className="photo-frame">
          <img src={blobUrl} alt={t('title.resit')} />
        </div>
      ) : (
        <div className="photo-placeholder">
          <Icon name="receipt" size={32} />
          …
        </div>
      )}

      {data && (
        <p className="hint" style={{ textAlign: 'center' }}>
          {data.businessName
            ? `${data.businessName} · ${data.number} · ${data.date}`
            : t('label.noBusinessName')}
        </p>
      )}

      <div className="row">
        <Button
          variant="primary"
          disabled={!blob}
          onClick={() => {
            if (!blob || !sale) return;
            void shareOrDownload(blob, `resit-${sale.id.slice(0, 8)}.png`);
          }}
        >
          {t('btn.share')}
        </Button>
        <Button
          disabled={!blob}
          onClick={() => {
            if (!blob || !sale) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `resit-${sale.id.slice(0, 8)}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          }}
        >
          {t('btn.download')}
        </Button>
      </div>

      <Button variant="linklike" onClick={() => navigate(-1)}>
        {t('btn.back')}
      </Button>
    </div>
  );
}
