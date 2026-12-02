// TASK-013 · MoneyInput: numeric keypad on phones (inputmode="decimal", TASK-030),
// value in sen, displayed text in RM. Validation via parseMoney (FUNC-026).

import { formatMoney, parseMoney } from '../lib/money';
import { t } from '../i18n';

type Props = {
  label: string;
  sen: number | null;
  onChangeSen: (sen: number | null, valid: boolean) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
};

export function MoneyInput({ label, sen, onChangeSen, error, hint, placeholder }: Props) {
  return (
    <div>
      <label>{label}</label>
      <input
        type="text"
        inputMode="decimal"
        placeholder={placeholder ?? t('placeholder.money')}
        defaultValue={sen === null ? '' : formatMoney(sen).replace('RM', '')}
        onChange={(e) => {
          const text = e.target.value;
          if (text.trim() === '') {
            onChangeSen(null, true);
            return;
          }
          const parsed = parseMoney(text);
          onChangeSen(parsed.ok ? parsed.sen : null, parsed.ok);
        }}
      />
      {hint && <p className="hint">{hint}</p>}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
