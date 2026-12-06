// ui-responsive-spec §3: persistent left sidebar on desktop (>=1024px).
// Brand + primary nav + LangSwitch / demo state pinned at the bottom.
// Labels reuse existing screen-title / button keys (no new strings beyond the
// capture nav item, added to both dictionaries).

import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { LangSwitch } from './LangSwitch';
import { Tag } from './Card';
import { t } from '../i18n';
import { useApp } from '../AppContext';

const NAV: Array<{ to: string; icon: IconName; label: string; end?: boolean }> = [
  { to: '/', icon: 'receipt', label: t('btn.home'), end: true },
  { to: '/receipt/new', icon: 'camera', label: t('nav.capture') },
  { to: '/receipts', icon: 'search', label: t('title.find') },
  { to: '/sell', icon: 'cart', label: t('title.sell') },
  { to: '/desserts', icon: 'store', label: t('title.desserts') },
  { to: '/records', icon: 'chart', label: t('title.records') },
  { to: '/privacy', icon: 'shield', label: t('title.privacy') },
  { to: '/account', icon: 'user', label: t('title.account') },
  { to: '/guide', icon: 'info', label: t('nav.guide') },
];

export function Sidebar() {
  const { demo } = useApp();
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
            {item.label}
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
