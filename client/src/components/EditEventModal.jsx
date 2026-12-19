/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";

function EditEventModal({ event, onClose, onSave }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    severity: "LOW",
    source: "",
  });

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title,
        description: event.description,
        severity: event.severity,
        source: event.source,
      });
    }
  }, [event]);

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSave(form);
  }

  if (!event) return null;

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-event-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="edit-event-title" style={{ marginBottom: 20 }}>
          Edit Event
        </h2>

        <form onSubmit={handleSubmit}>
          <label className="field">
            <span>Title</span>
            <input
              className="control"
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
              name="source"
              value={form.source}
              onChange={handleChange}
              required
            />
          </label>

          <div className="actions" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="btn btn-accent">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditEventModal;
