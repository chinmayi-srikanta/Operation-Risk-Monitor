import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import EventTable from "../components/EventTable";
import StatCard from "../components/StatCard";
import AlertTable from "../components/AlertTable";
import { useEffect, useState } from "react";

import CreateEvent from "../components/CreateEvent";
import { getEvents, getAlerts } from "../services/api";
function Dashboard() {
  const [events, setEvents] = useState([]);

  async function loadEvents() {
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (error) {
      console.error(error);
    }
  }
  async function loadAlerts() {
  try {
    const data = await getAlerts();
    setAlerts(data);
  } catch (error) {
    console.error(error);
  }
}

  useEffect(() => {
  loadEvents();
  loadAlerts();
}, []);
const [alerts, setAlerts] = useState([]);
  
  
  return (
<div>
      <Sidebar />

<main className="flex-1 ml-56 p-8">
        <Navbar title="Dashboard" />

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">

          <StatCard
  title="Total Events"
  value={events.length}
  subtitle="Stored in database"
/>

<StatCard
  title="Critical Events"
  value={events.filter(e => e.severity === "CRITICAL").length}
  subtitle="Need immediate attention"
/>

<StatCard
  title="Average Risk"
  value={
    events.length
      ? Math.round(
          events.reduce((sum, e) => sum + e.risk_score, 0) / events.length
        )
      : 0
  }
  subtitle="Risk Score"
/>

<StatCard
  title="Highest Risk"
  value={
    events.length
      ? Math.max(...events.map(e => e.risk_score))
      : 0
  }
  subtitle="Maximum Risk"
/>

        </div>

        <EventTable events={events} />
<AlertTable alerts={alerts} />
<CreateEvent onEventCreated={loadEvents} />
      </main>

    </div>
  );
}

export default Dashboard;