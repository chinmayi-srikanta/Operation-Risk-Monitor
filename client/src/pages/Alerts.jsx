import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import AlertTable from "../components/AlertTable";
import { getAlerts, resolveAlert } from "../services/api";

function Alerts() {
  const [alerts, setAlerts] = useState([]);

  async function loadAlerts() {
    try {
      const data = await getAlerts();
      setAlerts(data);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  async function handleResolve(id) {
    try {
      await resolveAlert(id);
      loadAlerts();
      alert("Alert resolved successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to resolve alert");
    }
  }

  return (
    <div>
      <Sidebar />

      <main className="ml-56 p-8">
        <Navbar title={"Alerts"} />

        

        <AlertTable
          alerts={alerts}
          onResolve={handleResolve}
        />
      </main>
    </div>
  );
}

export default Alerts;