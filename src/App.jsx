import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:4000",
});

const operations = [
  { value: "uppercase", label: "Uppercase" },
  { value: "lowercase", label: "Lowercase" },
  { value: "reverse", label: "Reverse String" },
  { value: "word_count", label: "Word Count" },
];

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [authMode, setAuthMode] = useState("login");
  const [auth, setAuth] = useState({ name: "", email: "", password: "" });
  const [tasks, setTasks] = useState([]);
  const [form, setForm] = useState({ title: "", inputText: "", operation: "uppercase" });
  const [error, setError] = useState("");

  const authHeader = useMemo(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token]
  );

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    const { data } = await api.get("/api/tasks", authHeader);
    setTasks(data);
  }, [authHeader, token]);

  useEffect(() => {
    fetchTasks().catch((err) => setError(err.response?.data?.message || err.message));
  }, [fetchTasks]);

  const submitAuth = async (event) => {
    event.preventDefault();
    setError("");
    const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload =
      authMode === "login"
        ? { email: auth.email, password: auth.password }
        : { name: auth.name, email: auth.email, password: auth.password };
    const { data } = await api.post(endpoint, payload);
    localStorage.setItem("token", data.token);
    setToken(data.token);
  };

  const createTask = async (event) => {
    event.preventDefault();
    await api.post("/api/tasks", form, authHeader);
    setForm({ title: "", inputText: "", operation: "uppercase" });
    await fetchTasks();
  };

  const runTask = async (taskId) => {
    await api.post(`/api/tasks/${taskId}/run`, {}, authHeader);
    await fetchTasks();
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken("");
    setTasks([]);
  };

  return (
    <main className="container">
      <h1>AI Task Processing Platform</h1>
      {!token ? (
        <form onSubmit={submitAuth} className="card">
          <h2>{authMode === "login" ? "Login" : "Register"}</h2>
          {authMode === "register" && (
            <input
              placeholder="Name"
              value={auth.name}
              onChange={(e) => setAuth({ ...auth, name: e.target.value })}
            />
          )}
          <input
            placeholder="Email"
            value={auth.email}
            onChange={(e) => setAuth({ ...auth, email: e.target.value })}
          />
          <input
            type="password"
            placeholder="Password"
            value={auth.password}
            onChange={(e) => setAuth({ ...auth, password: e.target.value })}
          />
          <button type="submit">{authMode === "login" ? "Login" : "Create Account"}</button>
          <button
            type="button"
            className="secondary"
            onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
          >
            Switch to {authMode === "login" ? "register" : "login"}
          </button>
        </form>
      ) : (
        <>
          <button className="secondary logout" onClick={logout}>
            Logout
          </button>
          <form onSubmit={createTask} className="card">
            <h2>Create Task</h2>
            <input
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <textarea
              placeholder="Input text"
              value={form.inputText}
              onChange={(e) => setForm({ ...form, inputText: e.target.value })}
            />
            <select
              value={form.operation}
              onChange={(e) => setForm({ ...form, operation: e.target.value })}
            >
              {operations.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
            <button type="submit">Create</button>
          </form>
          <section className="card">
            <h2>Tasks</h2>
            <button className="secondary" onClick={() => fetchTasks()}>
              Refresh
            </button>
            <div className="tasks">
              {tasks.map((task) => (
                <article key={task._id} className="task">
                  <h3>{task.title}</h3>
                  <p>Status: {task.status}</p>
                  <p>Operation: {task.operation}</p>
                  <p>Result: {task.result || "-"}</p>
                  <p>Error: {task.error || "-"}</p>
                  <details>
                    <summary>Logs</summary>
                    <pre>{(task.logs || []).join("\n")}</pre>
                  </details>
                  <button onClick={() => runTask(task._id)}>Run</button>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </main>
  );
}

export default App;
