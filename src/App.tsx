import { useEffect, useState } from 'react';
import { Layout, type Page } from './components/Layout';
import PatientsPage from './pages/Patients';
import ReportsPage from './pages/Reports';
import DoctorsPage from './pages/Doctors';
import PhonesPage from './pages/Phones';
import SettingsPage from './pages/Settings';

const pages: Page[] = ['patients', 'reports', 'doctors', 'phones', 'settings'];

function fromHash(): Page {
  const h = window.location.hash.replace('#/', '').replace('#', '');
  return (pages as string[]).includes(h) ? (h as Page) : 'patients';
}

export default function App() {
  const [page, setPageState] = useState<Page>(fromHash);
  const [phoneFocus, setPhoneFocus] = useState<{ patientId?: string; doctorId?: string }>({});

  useEffect(() => {
    const onHash = () => setPageState(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setPage = (p: Page) => {
    window.location.hash = `/${p}`;
    setPageState(p);
    window.scrollTo(0, 0);
  };

  const openPhones = (focus: { patientId?: string; doctorId?: string }) => {
    setPhoneFocus(focus);
    setPage('phones');
  };

  return (
    <Layout page={page} setPage={setPage}>
      {page === 'patients' && <PatientsPage openPhones={openPhones} goReports={() => setPage('reports')} />}
      {page === 'reports' && <ReportsPage openPhones={openPhones} />}
      {page === 'doctors' && <DoctorsPage openPhones={openPhones} />}
      {page === 'phones' && <PhonesPage focus={phoneFocus} />}
      {page === 'settings' && <SettingsPage />}
    </Layout>
  );
}
