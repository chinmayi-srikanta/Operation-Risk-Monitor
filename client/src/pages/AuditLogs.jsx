import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { getAuditLogs } from "../services/api";

function AuditLogs() {
  const [logs, setLogs] = useState([]);

  async function loadLogs() {
    try {
      const data = await getAuditLogs();
      setLogs(data);
    } catch (error) {
      console.error(error);
    }
  }

  useEffect(() => {
    loadLogs();
  }, []);

  return (
    <div>
      <Sidebar />

      <main className="ml-72 p-8">
        <Navbar title={"Audit Logs"} />

        

        <div className="card p-6">

          <table className="w-full table-auto">

            <thead>

              <tr className="border-b border-[var(--border)]">

                <th className="text-left py-3 px-4">
                  User
                </th>

                <th className="text-left py-3 px-4">
                  Action
                </th>

                <th className="text-left py-3 px-4">
                  Time
                </th>

              </tr>

            </thead>

            <tbody>

              {logs.map((log) => (

                <tr
                  key={log.id}
                  className="border-b border-[var(--border)]"
                >

                  <td className="py-4 px-4">
                    {log.user_name}
                  </td>

                  <td className="py-4 px-4">
                    {log.action}
                  </td>

                  <td className="py-4 px-4">
                    {new Date(log.created_at).toLocaleString()}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </main>
    </div>
  );
}

export default AuditLogs;