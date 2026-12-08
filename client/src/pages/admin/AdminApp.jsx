import { useState } from 'react';
import Layout from '../../components/Layout';
import Dashboard from './Dashboard';
import Inventory from './Inventory';
import Categories from './Categories';
import Transactions from './Transactions';
import Returns from './Returns';
import Restocks from './Restocks';
import AccountSettings from './AccountSettings';

const PAGES = {
  DASHBOARD: Dashboard, INVENTORY: Inventory, 'ITEM CATEGORY': Categories, TRANSACTIONS: Transactions,
  'RETURNED ITEMS': Returns, 'RESTOCKED ITEMS': Restocks, 'ACCOUNT SETTINGS': AccountSettings,
};

export default function AdminApp({ session, api, onLogout, setSession }) {
  const [view, setView] = useState('DASHBOARD');
  const Page = PAGES[view];
  return (
    <Layout nav={Object.keys(PAGES)} view={view} setView={setView} session={session} onLogout={onLogout}>
      <h1 className="t">{view}</h1>
      <Page key={view} api={api} session={session} setSession={setSession} />
    </Layout>
  );
}