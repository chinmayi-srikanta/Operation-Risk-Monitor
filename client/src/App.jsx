import { BrowserRouter, Routes, Route ,Navigate} from "react-router-dom";
import AuditLogs from "./pages/AuditLogs";
import Dashboard from "./pages/Dashboard";
import Events from "./pages/Events";
import Alerts from "./pages/Alerts";
import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        
        <Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>

        <Route path="/events" element={<ProtectedRoute><Events /> </ProtectedRoute>} />
        <Route path="/alerts" element={<ProtectedRoute><Alerts /></ProtectedRoute>} />
        <Route path="/audit-logs" element={<ProtectedRoute><AuditLogs /></ProtectedRoute>} />
        <Route path="/" element={<Login />} />
<Route path="/login" element={<Login />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;