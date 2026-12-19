function AlertTable({ alerts, onResolve }) {
  return (
    <div className="card p-6 mt-8">
      <h2 className="section-title mb-5">Active Alerts</h2>

      <table className="w-full table-auto">
        <thead>
          <tr className="border-b border-[var(--border)]">
            <th className="text-left py-3 px-4">Event</th>
            <th className="text-left py-3 px-4">Severity</th>
            <th className="text-left py-3 px-4">Risk</th>
            <th className="text-left py-3 px-4">Status</th>
            <th className="text-left py-3 px-4">Actions</th>
          </tr>
        </thead>

        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id} className="border-b border-[var(--border)]">
              <td className="py-4 px-4">{alert.title}</td>

              <td className="py-4 px-4">{alert.severity}</td>

              <td className="py-4 px-4">{alert.risk_score}</td>

              <td className="py-4 px-4">{alert.status}</td>

              <td className="py-4 px-4">
                {alert.status === "OPEN" ? (
                  <button
                    className="text-green-400 hover:text-green-300"
                    onClick={() => onResolve(alert.id)}
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="text-gray-400">Resolved</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AlertTable;
