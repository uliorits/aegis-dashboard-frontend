import { Navigate, Route, Routes } from 'react-router-dom';

import Layout from './components/Layout';
import AgentDetailsPage from './pages/AgentDetailsPage';
import JobsPage from './pages/JobsPage';
import NotFoundPage from './pages/NotFoundPage';
import OverviewPage from './pages/OverviewPage';

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/agents/:agentKey" element={<AgentDetailsPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;
