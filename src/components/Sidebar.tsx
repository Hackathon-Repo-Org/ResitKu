// ui-responsive-spec §3: persistent left sidebar on desktop (>=1024px).
// Brand + primary nav + LangSwitch / demo state pinned at the bottom.
// Labels reuse existing screen-title / button keys (no new strings beyond the
// capture nav item, added to both dictionaries).

import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { LangSwitch } from './LangSwitch';
import { Tag } from './Card';
import { t, useLang } from '../i18n';
import { useApp } from '../AppContext';

// Keys, not text: translated at render so the menu follows the BM/EN switch.
const NAV: Array<{ to: string; icon: IconName; labelKey: string; end?: boolean }> = [
  { to: '/', icon: 'receipt', labelKey: 'btn.home', end: true },
  { to: '/receipt/new', icon: 'camera', labelKey: 'nav.capture' },
  { to: '/receipts', icon: 'search', labelKey: 'title.find' },
  { to: '/sell', icon: 'cart', labelKey: 'title.sell' },
  { to: '/desserts', icon: 'store', labelKey: 'title.desserts' },
  { to: '/records', icon: 'chart', labelKey: 'title.records' },
  { to: '/privacy', icon: 'shield', labelKey: 'title.privacy' },
  { to: '/account', icon: 'user', labelKey: 'title.account' },
  { to: '/guide', icon: 'info', labelKey: 'nav.guide' },
  { to: '/install', icon: 'plus', labelKey: 'nav.install' },
];

export function Sidebar() {
  const { demo } = useApp();
  useLang(); // re-render on BM/EN switch
  return (
    <nav className="sidebar" aria-label={t('label.mainNav')}>
      <span className="sidebar-brand">
        <Icon name="receipt" size={24} />
        ResitKu
      </span>
      <div className="sidebar-nav">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <Icon name={item.icon} size={20} />
            {t(item.labelKey)}
          </NavLink>
        ))}
      </div>
      <div className="sidebar-footer">
        {demo && <Tag demo>{t('banner.demo')}</Tag>}
        <LangSwitch />
      </div>
    </nav>
  );
}
