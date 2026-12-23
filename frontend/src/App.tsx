import { useEffect, useState } from 'react';
import { EmergencyBanner } from './components/EmergencyBanner';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { AssistantIntroSection } from './components/AssistantIntroSection';
import { TrustedSourcesSection } from './components/TrustedSourcesSection';
import { DoctorsPreviewSection } from './components/DoctorsPreviewSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HealthCheckModal } from './components/HealthCheckModal';
import { SymptomCheckerModal } from './components/SymptomCheckerModal';
import { NearbyHospitalsModal } from './components/NearbyHospitalsModal';
import { AssistantPreviewModal } from './components/AssistantPreviewModal';
import { DoctorBookingPreviewModal } from './components/DoctorBookingPreviewModal';
import { LegalModal } from './components/LegalModal';
import { UserDashboard } from './components/UserDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import type { DemoDoctor } from './data/siteContent';
import {
  apiRequest,
  getStoredToken,
  setStoredToken,
  type ApiDoctor,
  type AuthUser,
} from './lib/api';

const TRACKED_SECTIONS = [
  'home',
  'about',
  'services',
  'health-check',
  'ai-assistant',
  'doctors',
  'contact',
];

export function App() {
  const [showEmergencyBanner, setShowEmergencyBanner] = useState(true);
  const [activeSection, setActiveSection] = useState('home');

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [view, setView] = useState<'landing' | 'dashboard'>('landing');
  const [refreshTick, setRefreshTick] = useState(0);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');

  const [healthCheckOpen, setHealthCheckOpen] = useState(false);
  const [symptomCheckerOpen, setSymptomCheckerOpen] = useState(false);
  const [hospitalsOpen, setHospitalsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantPrompt, setAssistantPrompt] = useState<string | null>(null);

  const [selectedDoctor, setSelectedDoctor] = useState<DemoDoctor | null>(null);
  const [selectedDoctorDbId, setSelectedDoctorDbId] = useState<number | null>(null);

  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<'privacy' | 'disclaimer'>('disclaimer');

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    apiRequest<AuthUser>('/api/auth/me')
      .then((user) => setCurrentUser(user))
      .catch(() => setStoredToken(null));
  }, []);

  useEffect(() => {
    if (view !== 'landing') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.3, 0.6] }
    );

    TRACKED_SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [view]);

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const openLegal = (tab: 'privacy' | 'disclaimer') => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const handleAuthSuccess = (user: AuthUser) => {
    setCurrentUser(user);
    setView('dashboard');
  };

  const handleLogout = () => {
    setStoredToken(null);
    setCurrentUser(null);
    setView('landing');
  };

  const openAssistantWithPrompt = (prompt?: string) => {
    setAssistantPrompt(prompt ?? null);
    setAssistantOpen(true);
  };

  const handleSelectApiDoctor = (doc: ApiDoctor) => {
    setSelectedDoctor({
      id: `api-${doc.id}`,
      name: doc.name,
      initials: doc.initials,
      specialty: doc.specialty,
      location: doc.location,
      experienceYears: doc.experience_years,
      languages: doc.languages,
      clinicLabel: doc.clinic_label,
    });
    setSelectedDoctorDbId(doc.id);
  };

  const handleSelectDemoCardDoctor = async (doc: DemoDoctor) => {
    setSelectedDoctor(doc);
    try {
      const apiDoctors = await apiRequest<ApiDoctor[]>('/api/doctors');
      const match = apiDoctors.find((d) => d.name === doc.name);
      setSelectedDoctorDbId(match?.id ?? apiDoctors[0]?.id ?? 1);
    } catch {
      setSelectedDoctorDbId(1);
    }
  };

  if (view === 'dashboard' && currentUser) {
    return (
      <>
        {currentUser.role === 'admin' ? (
          <AdminDashboard
            user={currentUser}
            onBackToSite={() => setView('landing')}
            onLogout={handleLogout}
          />
        ) : (
          <UserDashboard
            user={currentUser}
            onUserUpdated={setCurrentUser}
            onOpenHealthCheck={() => setHealthCheckOpen(true)}
            onSelectDoctor={handleSelectApiDoctor}
            onBackToSite={() => setView('landing')}
            onLogout={handleLogout}
            refreshTick={refreshTick}
          />
        )}

        <HealthCheckModal
          isOpen={healthCheckOpen}
          onClose={() => setHealthCheckOpen(false)}
          onAssessmentSaved={() => setRefreshTick((t) => t + 1)}
          onAskAssistant={(prompt) => openAssistantWithPrompt(prompt)}
        />

        <SymptomCheckerModal
          isOpen={symptomCheckerOpen}
          onClose={() => setSymptomCheckerOpen(false)}
          onAskAssistant={(prompt) => openAssistantWithPrompt(prompt)}
        />

        <AssistantPreviewModal
          key={`dash-chat-${assistantOpen}-${assistantPrompt ?? 'none'}`}
          isOpen={assistantOpen}
          initialPrompt={assistantPrompt}
          onClose={() => {
            setAssistantOpen(false);
            setAssistantPrompt(null);
            setRefreshTick((t) => t + 1);
          }}
        />

        <DoctorBookingPreviewModal
          key={selectedDoctor?.id ?? 'no-doctor'}
          doctor={selectedDoctor}
          doctorDbId={selectedDoctorDbId}
          currentUser={currentUser}
          onRequireLogin={() => openAuth('login')}
          onBooked={() => setRefreshTick((t) => t + 1)}
          onClose={() => {
            setSelectedDoctor(null);
            setSelectedDoctorDbId(null);
          }}
        />
      </>
    );
  }

  return (
    <>
      {showEmergencyBanner && (
        <EmergencyBanner
          onDismiss={() => setShowEmergencyBanner(false)}
          onFindHospitals={() => setHospitalsOpen(true)}
        />
      )}

      <Navbar
        activeSection={activeSection}
        currentUser={currentUser}
        onOpenAuth={openAuth}
        onOpenDashboard={() => setView('dashboard')}
        onLogout={handleLogout}
      />

      <main>
        <HeroSection
          onStartHealthCheck={() => setHealthCheckOpen(true)}
          onOpenSymptomChecker={() => setSymptomCheckerOpen(true)}
          onOpenAssistant={() => openAssistantWithPrompt()}
        />

        <AboutSection />

        <ServicesSection
          onStartHealthCheck={() => setHealthCheckOpen(true)}
          onOpenSymptomChecker={() => setSymptomCheckerOpen(true)}
          onOpenAssistant={() => openAssistantWithPrompt()}
          onOpenAuth={openAuth}
        />

        <AssistantIntroSection onOpenAssistant={() => openAssistantWithPrompt()} />

        <TrustedSourcesSection />

        <DoctorsPreviewSection
          onSelectDoctorForPreview={(doctor) => void handleSelectDemoCardDoctor(doctor)}
          onFindHospitals={() => setHospitalsOpen(true)}
        />

        <ContactSection />
      </main>

      <Footer
        onOpenLegal={openLegal}
        onStartHealthCheck={() => setHealthCheckOpen(true)}
        onOpenAssistant={() => openAssistantWithPrompt()}
      />

      <AuthModal
        key={`auth-${authMode}-${authModalOpen}`}
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      <HealthCheckModal
        isOpen={healthCheckOpen}
        onClose={() => setHealthCheckOpen(false)}
        onAssessmentSaved={() => setRefreshTick((t) => t + 1)}
        onAskAssistant={(prompt) => openAssistantWithPrompt(prompt)}
      />

      <SymptomCheckerModal
        isOpen={symptomCheckerOpen}
        onClose={() => setSymptomCheckerOpen(false)}
        onAskAssistant={(prompt) => openAssistantWithPrompt(prompt)}
      />

      <NearbyHospitalsModal
        isOpen={hospitalsOpen}
        onClose={() => setHospitalsOpen(false)}
      />

      <AssistantPreviewModal
        key={`landing-chat-${assistantOpen}-${assistantPrompt ?? 'none'}`}
        isOpen={assistantOpen}
        initialPrompt={assistantPrompt}
        onClose={() => {
          setAssistantOpen(false);
          setAssistantPrompt(null);
        }}
      />

      <DoctorBookingPreviewModal
        key={selectedDoctor?.id ?? 'no-doctor'}
        doctor={selectedDoctor}
        doctorDbId={selectedDoctorDbId}
        currentUser={currentUser}
        onRequireLogin={() => openAuth('login')}
        onBooked={() => setRefreshTick((t) => t + 1)}
        onClose={() => {
          setSelectedDoctor(null);
          setSelectedDoctorDbId(null);
        }}
      />

      <LegalModal
        key={`legal-${legalTab}-${legalOpen}`}
        isOpen={legalOpen}
        initialTab={legalTab}
        onClose={() => setLegalOpen(false)}
      />
    </>
  );
}

export default App;
