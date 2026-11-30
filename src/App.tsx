import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router'
import { SessionProvider } from '@/features/questionnaire/SessionContext'
import { LandingPage } from '@/features/landing/LandingPage'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { QuestionnairePage } from '@/features/questionnaire/QuestionnairePage'
import { ContextPage } from '@/features/questionnaire/ContextPage'
import { HelpPage } from '@/features/help/HelpPage'
import { PrivacyPage } from '@/features/help/PrivacyPage'
import { MethodPage } from '@/features/help/MethodPage'
import { Layout } from '@/components/Layout'

const ReportPage = lazy(() =>
  import('@/features/report/index').then((module) => ({ default: module.ReportPage })),
)

export default function App() {
  return (
    <SessionProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/questionnaire" element={<QuestionnairePage />} />
          <Route path="/context" element={<ContextPage />} />
          <Route path="/report" element={(
            <Suspense fallback={(
              <div role="status" className="mx-auto max-w-2xl px-4 py-8">
                <h1 className="mb-2 text-2xl font-bold text-gray-900">Przygotowuję raport</h1>
                <p className="text-sm text-gray-600">Za chwilę pojawi się podsumowanie.</p>
              </div>
            )}>
              <ReportPage />
            </Suspense>
          )} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/method" element={<MethodPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </SessionProvider>
  )
}
