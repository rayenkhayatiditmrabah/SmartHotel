import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { hotelService } from './services/api.services';
import { useQuery } from '@tanstack/react-query';

const queryClient = new QueryClient();

function MarketplaceHome() {
  const { data, isLoading } = useQuery({
    queryKey: ['hotels'],
    queryFn: () => hotelService.list(),
  });

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="text-3xl font-bold">SmartHotel — Tunisie (TND)</h1>
      {isLoading ? (
        <p className="mt-4 text-sm text-slate-500">Chargement...</p>
      ) : (
        <pre className="mt-4 rounded border p-4 text-xs">{JSON.stringify(data, null, 2)}</pre>
      )}
    </main>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="*" element={<MarketplaceHome />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
