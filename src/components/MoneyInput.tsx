// TASK-013 · MoneyInput: numeric keypad on phones (inputmode="decimal", TASK-030),
// value in sen, displayed text in RM. Validation via parseMoney (FUNC-026).

import { useEffect, useRef, useState } from 'react';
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
  // FQ-065 rework: the TYPED TEXT is the component's own state, so what she
  // types stays on screen exactly as typed (even invalid text like "abc") and
  // the value only changes from OUTSIDE when the sen prop changes (edit-mode
  // load). Formatting back through formatMoney inside onChange re-wrote every
  // keystroke ("1" → "1.00" → "1.002") and swallowed invalid text.
  const [text, setText] = useState<string>(sen === null ? '' : formatMoney(sen).replace('RM', ''));
  // last sen value this component REPORTED (or received from outside); when the
  // prop changes to something else, the text is replaced (edit-mode load)
  const lastSen = useRef<number | null>(sen);

  useEffect(() => {
    if (sen !== lastSen.current) {
      lastSen.current = sen;
      setText(sen === null ? '' : formatMoney(sen).replace('RM', ''));
    }
  }, [sen]);

  return (
    <div>
      <label>{label}</label>
      <input
        type="text"
        inputMode="decimal"
        placeholder={placeholder ?? t('placeholder.money')}
        value={text}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          if (next.trim() === '') {
            // FQ-065 rework 2: record the value we REPORT (null here), not the
            // old prop — the stateful parent will pass sen=null back and the
            // effect must not reformat our own report.
            lastSen.current = null;
            onChangeSen(null, true);
            return;
          }
          const parsed = parseMoney(next);
          lastSen.current = parsed.ok ? parsed.sen : null;
          onChangeSen(parsed.ok ? parsed.sen : null, parsed.ok);
        }}
      />
      {hint && <p className="hint">{hint}</p>}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
