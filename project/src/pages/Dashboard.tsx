import { useState } from 'react';
import { LogOut, Phone } from 'lucide-react';
import { Profile, COMPANY } from '@/lib/supabase';
import Sidebar from '@/components/Sidebar';
import Overview from '@/pages/Overview';
import Members from '@/pages/Members';
import MemberDetail from '@/pages/MemberDetail';
import RecordPayment from '@/pages/RecordPayment';
import PlansPage from '@/pages/PlansPage';
import Placeholder from '@/pages/Placeholder';

type Props = {
  profile: Profile;
  onSignOut: () => void;
};

const STAFF_NAV = ['Dashboard', 'Members', 'Payments'];
const ADMIN_NAV = [
  'Dashboard',
  'Users',
  'Members',
  'Plans',
  'Family Cars',
  'Caskets',
  'Gallery',
  'Stories',
  'Vouchers',
  'Payments',
  'Notifications',
  'Settings',
];

export default function Dashboard({ profile, onSignOut }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [nav, setNav] = useState('Dashboard');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const items = profile.role === 'admin' ? ADMIN_NAV : STAFF_NAV;
  const active = items.includes(nav) ? nav : 'Dashboard';

  const goto = (id: string) => {
    setNav(id);
    setMenuOpen(false);
  };

  const openMember = (id: string) => {
    setSelectedMemberId(id);
    setNav('Members');
    setMenuOpen(false);
  };

  const isAdmin = profile.role === 'admin';

  const page = () => {
    if (active === 'Dashboard') return <Overview isAdmin={isAdmin} goto={goto} openMember={openMember} />;
    if (active === 'Members') {
      return selectedMemberId ? (
        <MemberDetail
          memberId={selectedMemberId}
          onBack={() => setSelectedMemberId(null)}
          goto={goto}
        />
      ) : (
        <Members openMember={openMember} goto={goto} />
      );
    }
    if (active === 'Payments') return <RecordPayment />;
    if (active === 'Plans') return <PlansPage />;
    return <Placeholder title={active} />;
  };

  return (
    <div className="min-h-screen bg-night flex">
      <Sidebar
        items={items}
        active={active}
        onSelect={goto}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-night-800/95 backdrop-blur border-b border-gold/20">
          <div className="flex items-center gap-3 px-4 sm:px-6 py-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="md:hidden p-2 text-gold hover:bg-night-600 rounded-lg"
              aria-label="Open menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <h1 className="hidden lg:block font-display text-lg text-white whitespace-nowrap">
              Thembalethu Funeral Services
              <span className="text-gold"> - A Legacy of Dignity</span>
            </h1>

            <div className="flex-1 max-w-md mx-auto lg:mx-0 lg:ml-6">
              <input
                placeholder="Search by name or phone..."
                className="w-full rounded-full bg-night-700 border border-gold/25 px-4 py-2 text-sm text-white placeholder-gray-500 outline-none focus:border-gold"
              />
            </div>

            <div className="ml-auto flex items-center gap-3 sm:gap-4">
              <button className="relative p-2 text-gray-400 hover:text-gold" aria-label="Notifications">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0v1a3 3 0 1 1-6 0v-1m6 0H9"
                  />
                </svg>
              </button>

              <a
                href={`tel:${COMPANY.phone.replace(/\s/g, '')}`}
                className="hidden sm:flex items-center gap-1.5 text-sm text-gold hover:text-gold-bright"
              >
                <Phone className="w-4 h-4" /> {COMPANY.phone}
              </a>

              <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-gold/20">
                <div className="w-8 h-8 rounded-full bg-gold text-night-900 flex items-center justify-center text-sm font-semibold uppercase">
                  {(profile.full_name || profile.email).charAt(0)}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="text-sm text-white">{profile.full_name || profile.email}</p>
                  <p className="text-[11px] uppercase tracking-wider text-gold">{profile.role}</p>
                </div>
                <button
                  onClick={onSignOut}
                  className="p-2 text-gray-400 hover:text-red-400"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{page()}</main>
      </div>
    </div>
  );
}
