import { lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { retryQuery } from '@/lib/pokeapi/client';
import { ThemeProvider } from '@/components/ThemeProvider';
import { Skeleton } from '@/components/ui/skeleton';
import { PageMetadata } from '@/components/PageMetadata';
import { AppErrorBoundary } from '@/components/AppErrorBoundary';

const Index = lazy(() => import('./pages/Index'));
const GenerationPage = lazy(() => import('./pages/GenerationPage'));
const NationalDexPage = lazy(() => import('./pages/NationalDexPage'));
const PokemonDetailPage = lazy(() => import('./pages/PokemonDetailPage'));
const SpecialFormsPage = lazy(() => import('./pages/SpecialFormsPage'));
const RegionalForms = lazy(() => import('./pages/RegionalForms'));
const TeamBuilderPage = lazy(() => import('./pages/TeamBuilderPage'));
const GamesPage = lazy(() => import('./pages/GamesPage'));
const SudomonPage = lazy(() => import('./pages/SudomonPage'));
const MtSilverPage = lazy(() => import('./pages/MtSilverPage'));
const ArceusPage = lazy(() => import('./pages/ArceusPage'));
const WhoIsThatPage = lazy(() => import('./pages/WhoIsThatPage'));
const DailymonPage = lazy(() => import('./pages/DailymonPage'));
const PokrillionPage = lazy(() => import('./pages/PokrillionPage'));
const VelhaPage = lazy(() => import('./pages/VelhaPage'));
const CareerPage = lazy(() => import('./pages/CareerPage'));
const RandomizerPage = lazy(() => import('./pages/RandomizerPage'));
const ExtrasPage = lazy(() => import('./pages/ExtrasPage'));
const NuzlockePage = lazy(() => import('./pages/NuzlockePage'));
const CatchRatePage = lazy(() => import('./pages/CatchRatePage'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const GuidesPage = lazy(() => import('./pages/GuidesPage'));
const NotFound = lazy(() => import('./pages/NotFound'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 30,
      gcTime: 1000 * 60 * 60,
      refetchOnWindowFocus: false,
      retry: retryQuery,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="space-y-4 w-64">
        <Skeleton className="h-8 w-48 mx-auto" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4 mx-auto" />
      </div>
    </div>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <BrowserRouter>
        <PageMetadata />
        <AppErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/national" element={<NationalDexPage />} />
              <Route path="/generation/:id" element={<GenerationPage />} />
              <Route path="/pokemon/:id" element={<PokemonDetailPage />} />
              <Route path="/mega" element={<SpecialFormsPage key="mega" type="mega" />} />
              <Route path="/gmax" element={<SpecialFormsPage key="gmax" type="gmax" />} />
              <Route path="/regional-forms" element={<RegionalForms />} />
              <Route path="/teambuilder/:code?" element={<TeamBuilderPage />} />
              <Route path="/jogos" element={<GamesPage />} />
              <Route path="/jogos/sudomon" element={<SudomonPage />} />
              <Route path="/jogos/quem-e-esse-pokemon" element={<WhoIsThatPage />} />
              <Route path="/jogos/dailymon" element={<DailymonPage />} />
              <Route path="/jogos/pokrillion" element={<PokrillionPage />} />
              <Route path="/jogos/tic-poke-toe" element={<VelhaPage />} />
              <Route path="/jogos/mestre-pokemon" element={<CareerPage />} />
              <Route path="/jogos/mestre-pokemon/monte-prateado" element={<MtSilverPage />} />
              <Route path="/jogos/mestre-pokemon/monte-prateado/arceus" element={<ArceusPage />} />
              <Route path="/jogos/randomizer" element={<RandomizerPage />} />
              <Route path="/extras" element={<ExtrasPage />} />
              <Route path="/extras/nuzlocke/:code?" element={<NuzlockePage />} />
              <Route path="/extras/captura" element={<CatchRatePage />} />
              <Route path="/guias/:slug?" element={<GuidesPage />} />
              <Route path="/sobre" element={<InfoPage key="sobre" page="sobre" />} />
              <Route path="/contato" element={<InfoPage key="contato" page="contato" />} />
              <Route
                path="/privacidade"
                element={<InfoPage key="privacidade" page="privacidade" />}
              />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AppErrorBoundary>
      </BrowserRouter>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
