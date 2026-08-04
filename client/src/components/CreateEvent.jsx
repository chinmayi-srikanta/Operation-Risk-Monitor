import { useState } from "react";
import { createEvent } from "../services/api";

function CreateEvent({ onEventCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    severity: "",
    source: "",
  });

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      await createEvent(form);

      setForm({
        title: "",
        description: "",
        severity: "",
        source: "",
      });

      onEventCreated();

      alert("Event created successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to create event");
    }
  }

  return (
    <form className="card p-6 mt-8" onSubmit={handleSubmit}>
      <h2 className="section-title mb-6">
        Create New Event
      </h2>

      <input
        className="input-field mb-4"
        type="text"
        name="title"
        placeholder="Title"
        value={form.title}
        onChange={handleChange}
        required
      />

      <textarea
        className="input-field mb-4"
        name="description"
        placeholder="Description"
        value={form.description}
        onChange={handleChange}
        required
      />

      <select
        className="input-field mb-4"
        name="severity"
        placeholder="Severity"
        value={form.severity}
        onChange={handleChange}
      >
        <option value="" disabled className="text-#A3A3A3">
  Select Severity
</option>
        <option value="LOW">LOW</option>
        <option value="MEDIUM">MEDIUM</option>
        <option value="HIGH">HIGH</option>
        <option value="CRITICAL">CRITICAL</option>
      </select>

      <input
        className="input-field mb-6"
        type="text"
        name="source"
        placeholder="Source"
        value={form.source}
        onChange={handleChange}
        required
      />

      <button
        type="submit"
        className="btn-primary"
      >
        Create Event
      </button>
    </form>
  );
}

export default CreateEvent;