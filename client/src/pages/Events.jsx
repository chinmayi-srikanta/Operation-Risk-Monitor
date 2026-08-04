import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import EventTable from "../components/EventTable";
import EditEventModal from "../components/EditEventModal";
import {
  getEvents,
  deleteEvent,
  updateEvent,
} from "../services/api";

function Events() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
const [editingEvent, setEditingEvent] = useState(null);
  async function loadEvents() {
    try {
      const data = await getEvents();
      setEvents(data);
    } catch (error) {
      console.error(error);
    }
  }
async function handleDelete(id) {
  const confirmDelete = window.confirm(
    "Are you sure you want to delete this event?"
  );

  if (!confirmDelete) return;

  try {
    await deleteEvent(id);
    loadEvents();
  } catch (error) {
    console.error(error);
    alert("Failed to delete event");
  }
}
function handleEdit(event) {
  setEditingEvent(event);
}
async function handleSave(updatedEvent) {
  try {
    await updateEvent(editingEvent.id, updatedEvent);

    setEditingEvent(null);

    loadEvents();

    alert("Event updated successfully!");

  } catch (error) {

    console.error(error);

    alert("Failed to update event");
  }
}
  useEffect(() => {
    loadEvents();
  }, []);

  const filteredEvents = events.filter((event) =>
    event.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <Sidebar />

      <main className="ml-56 p-8">
        <Navbar title={"Events"} />

        

        <input
          type="text"
          placeholder="Search events..."
          className="input-field w-80 mb-6"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <EventTable
  events={filteredEvents}
  onEdit={handleEdit}
  onDelete={handleDelete}
/>
<EditEventModal
  event={editingEvent}
  onClose={() => setEditingEvent(null)}
  onSave={handleSave}
/>
      </main>
    </div>
  );
}

export default Events;