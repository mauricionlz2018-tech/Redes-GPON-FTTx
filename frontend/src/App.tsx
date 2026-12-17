import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NetworkProvider } from './context/NetworkContext';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { MapViewPage } from './pages/MapViewPage';
import { ClientsPage } from './pages/ClientsPage';
import { ReportsPage } from './pages/ReportsPage';
import { UsersManagementPage } from './pages/UsersManagementPage';
import { AssistantChatbot } from './components/AssistantChatbot';
import { DataDisclaimerModal } from './components/DataDisclaimerModal';

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (user?.rol !== 'Admin') {
    return <Navigate to="/mapa" replace />;
  }
  return <>{children}</>;
};

const ProtectedLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  const [showDisclaimer, setShowDisclaimer] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      const acknowledged = sessionStorage.getItem('gpon_disclaimer_acknowledged');
      if (!acknowledged) {
        setShowDisclaimer(true);
      }
    }
  }, [user]);

  React.useEffect(() => {
    const handleOpen = () => setShowDisclaimer(true);
    window.addEventListener('open-gpon-disclaimer', handleOpen);
    return () => window.removeEventListener('open-gpon-disclaimer', handleOpen);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center text-sky-500">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200 flex flex-col w-full overflow-x-hidden">
      <Navbar />
      <main className="flex-1 pb-20 sm:pb-8 w-full max-w-full overflow-x-hidden">{children}</main>
      {/* Modal de Aviso de Privacidad y Entorno de Pruebas */}
      <DataDisclaimerModal
        isOpen={showDisclaimer}
        onClose={() => setShowDisclaimer(false)}
      />
      {/* Asistente Virtual y Manual Interactivo de Red */}
      <AssistantChatbot />
    </div>
  );
};

export const App: React.FC = () => {
  // Bloquear desplazamiento de la interfaz principal cuando cualquier formulario/modal (fixed inset-0) esté abierto
  React.useEffect(() => {
    const syncBodyScrollLock = () => {
      const hasActiveOverlay = Boolean(document.querySelector('.fixed.inset-0'));
      document.documentElement.classList.toggle('gpon-modal-open', hasActiveOverlay);
      document.body.classList.toggle('gpon-modal-open', hasActiveOverlay);
    };

    syncBodyScrollLock();
    const observer = new MutationObserver(syncBodyScrollLock);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('gpon-modal-open');
      document.body.classList.remove('gpon-modal-open');
    };
  }, []);

  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <NetworkProvider>
            <Router>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route
                  path="/mapa"
                  element={
                    <ProtectedLayout>
                      <MapViewPage />
                    </ProtectedLayout>
                  }
                />

                <Route
                  path="/clientes"
                  element={
                    <ProtectedLayout>
                      <ClientsPage />
                    </ProtectedLayout>
                  }
                />

                <Route
                  path="/reportes"
                  element={
                    <ProtectedLayout>
                      <ReportsPage />
                    </ProtectedLayout>
                  }
                />

                <Route
                  path="/usuarios"
                  element={
                    <ProtectedLayout>
                      <AdminRoute>
                        <UsersManagementPage />
                      </AdminRoute>
                    </ProtectedLayout>
                  }
                />

                <Route path="*" element={<Navigate to="/mapa" replace />} />
              </Routes>
            </Router>
          </NetworkProvider>
        </AuthProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
};

export default App;

