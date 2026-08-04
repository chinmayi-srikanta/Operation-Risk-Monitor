import { useNavigate } from "react-router-dom";

function Navbar({ title }) {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("user"));

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  }

  return (
    <header className="flex justify-between items-center mb-8">

      <div>

        <h1 className="page-title">
  {title}
</h1>

        

      </div>

      <div className="flex items-center gap-4">

        <div className="card px-4 py-2">
          {user?.name}
        </div>

        <button
          onClick={handleLogout}
          className="btn-primary"
        >
          Logout
        </button>

      </div>

    </header>
  );
}

export default Navbar;