function EventTable({ events, onEdit, onDelete }) {
  return (
    <div className="card p-6">

      <h2 className="section-title mb-5">
        Recent Operational Events
      </h2>

      <table className="w-full table-auto">

        <thead>

          <tr className="border-b border-[var(--border)]">

            <th className="text-left py-3 px-4">Title</th>

            <th className="text-left py-3 px-4">Severity</th>

            <th className="text-left py-3 px-4">Risk Score</th>

            <th className="text-left py-3 px-4">Source</th>

            <th className="text-left py-3 px-4">Created By</th>

            <th className="text-left py-3 px-4">Actions</th>

          </tr>

        </thead>

        <tbody>

          {events.map((event) => (

            <tr
              key={event.id}
              className="border-b border-[var(--border)]"
            >

              <td className="py-4 px-4">{event.title}</td>

              <td className="py-4 px-4">{event.severity}</td>

              <td className="py-4 px-4">{event.risk_score}</td>

              <td className="py-4 px-4">{event.source}</td>

              <td className="py-4 px-4">{event.created_by_name}</td>

              <td className="py-4 px-4">

                <button
                  className="text-gray-300 hover:text-gray-200 mr-4"
                  onClick={() => onEdit(event)}
                >
                  Edit
                </button>

                <button
                  className="text-red-400 hover:text-red-300"
                  onClick={() => onDelete(event.id)}
                >
                  Delete
                </button>

              </td>

            </tr>

          ))}

        </tbody>

      </table>

    </div>
  );
}

export default EventTable;