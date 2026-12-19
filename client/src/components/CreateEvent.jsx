import { useState } from "react";
import { createEvent } from "../services/api";

function CreateEvent({ onEventCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    severity: "",
    source: "",
  });
  const [message, setMessage] = useState("");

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

      setMessage("Event created successfully");
    } catch (error) {
      console.error(error);
      setMessage(
        error.response?.data?.error?.message ||
          error.response?.data?.message ||
          "Can't reach the server",
      );
    }
  }

  return (
    <form className="section event-create" onSubmit={handleSubmit}>
      <h2 style={{ marginBottom: 20 }}>Create New Event</h2>

      <label className="field">
        <span>Title</span>
        <input
          className="control"
          type="text"
          name="title"
          value={form.title}
          onChange={handleChange}
          required
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          className="control"
          name="description"
          rows="3"
          value={form.description}
          onChange={handleChange}
          required
        />
      </label>

      <label className="field">
        <span>Severity</span>
        <select
          className="control"
          name="severity"
          value={form.severity}
          onChange={handleChange}
          required
        >
          <option value="" disabled>
            Select severity
          </option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </label>

      <label className="field">
        <span>Source</span>
        <input
          className="control"
          type="text"
          name="source"
          value={form.source}
          onChange={handleChange}
          required
        />
      </label>

      <button type="submit" className="btn btn-accent">
        Create Event
      </button>
      {message && (
        <p className="muted" role="status">
          {message}
        </p>
      )}
    </form>
  );
}

export default CreateEvent;
