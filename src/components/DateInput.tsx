// TASK-013 · DateInput: large, default today MYT, future dates refused client-side
// (REQ-005, ISS-010), hint hint.checkDate so she confirms the date.

import { t } from '../i18n';
import { todayMYT } from '../lib/dates';

type Props = {
  label: string;
  value: string;
  onChange: (iso: string | null, valid: boolean) => void;
  error?: string | null;
};

export function DateInput({ label, value, onChange, error }: Props) {
  return (
    <div>
      <label>{label}</label>
      <input
        type="date"
        value={value}
        min="2000-01-01"
        max={todayMYT()}
        onChange={(e) => {
          const v = e.target.value;
          if (!v) {
            onChange(null, false);
            return;
          }
          onChange(v, v <= todayMYT() && v >= '2000-01-01');
        }}
        style={{ fontSize: '1.1rem', fontWeight: 600 }}
      />
      <p className="hint">{t('hint.checkDate')}</p>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
