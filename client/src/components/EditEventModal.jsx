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
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center">

      <div className="card p-6 w-[500px]">

        <h2 className="section-title mb-6">
          Edit Event
        </h2>

        <form onSubmit={handleSubmit}>

          <input
            className="input-field mb-4"
            name="title"
            value={form.title}
            onChange={handleChange}
          />

          <textarea
            className="input-field mb-4"
            name="description"
            value={form.description}
            onChange={handleChange}
          />

          <select
            className="input-field mb-4"
            name="severity"
            value={form.severity}
            onChange={handleChange}
          >
            <option value="LOW">LOW</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HIGH">HIGH</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>

          <input
            className="input-field mb-6"
            name="source"
            value={form.source}
            onChange={handleChange}
          />

          <div className="flex justify-end gap-4">

            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn-primary"
            >
              Save Changes
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

export default EditEventModal;