import { AuthProvider, useAuth } from './lib/auth';
import { RouterProvider, useRouter } from './lib/router';
import { Layout } from './components/Layout';
import { Spinner } from './components/ui';
import { AuthPage } from './pages/Auth';
import { DashboardPage } from './pages/Dashboard';
import { AssessmentPage } from './pages/Assessment';
import { AnalyticsPage } from './pages/Analytics';
import { FamilyPage } from './pages/Family';
import { WomensWellnessPage } from './pages/WomensWellness';
import { MentalWellnessPage } from './pages/MentalWellness';
import { MedicinePage } from './pages/Medicine';
import { AppointmentsPage } from './pages/Appointments';
import { EmergencyPage } from './pages/Emergency';
import { NutritionPage } from './pages/Nutrition';
import { ElderCarePage } from './pages/ElderCare';
import { ProfilePage } from './pages/Profile';
import { AdminPage } from './pages/Admin';

function Routes() {
  const { path } = useRouter();
  const { user, loading } = useAuth();

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Spinner /></div>;
  if (!user) return <AuthPage />;

  const pages: Record<string, React.ReactNode> = {
    '/dashboard': <DashboardPage />,
    '/assessment': <AssessmentPage />,
    '/analytics': <AnalyticsPage />,
    '/family': <FamilyPage />,
    '/women': <WomensWellnessPage />,
    '/mental': <MentalWellnessPage />,
    '/medicine': <MedicinePage />,
    '/appointments': <AppointmentsPage />,
    '/emergency': <EmergencyPage />,
    '/nutrition': <NutritionPage />,
    '/elder': <ElderCarePage />,
    '/profile': <ProfilePage />,
    '/admin': <AdminPage />,
  };

  const page = pages[path] ?? <DashboardPage />;

  return <Layout>{page}</Layout>;
}

function App() {
  return (
    <AuthProvider>
      <RouterProvider>
        <Routes />
      </RouterProvider>
    </AuthProvider>
  );
}

export default App;
