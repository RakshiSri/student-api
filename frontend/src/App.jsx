
import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const AUTH_API = "http://localhost:3001/api/auth";
const STUDENT_API = "http://localhost:3001/api/students";

function App() {
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || ""
  );

  const [isRegister, setIsRegister] = useState(false);

  const [students, setStudents] = useState([]);

  const [form, setForm] = useState({
    name: "",
    rollNumber: "",
    email: ""
  });

  const [credentials, setCredentials] = useState({
    email: "",
    password: ""
  });

  const [registerData, setRegisterData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });

  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // JWT Authentication
  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // LOGIN
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post(
        `${AUTH_API}/login`,
        credentials
      );

      const receivedToken = response.data.token;

      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);
      setMessage("Login successful!");

    } catch (error) {
      setMessage(
        error.response?.data?.message || "Login failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // STUDENT REGISTRATION
  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    if (
      registerData.password !==
      registerData.confirmPassword
    ) {
      setMessage("Passwords do not match.");
      setLoading(false);
      return;
    }

    if (registerData.password.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(
        `${AUTH_API}/register`,
        {
          name: registerData.name,
          email: registerData.email,
          password: registerData.password
        }
      );

      const receivedToken = response.data.token;

      localStorage.setItem("token", receivedToken);
      setToken(receivedToken);

      setMessage("Registration successful!");

      setRegisterData({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
      });

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setStudents([]);
    setMessage("Logged out successfully.");
    handleCancel();
  };

  // FETCH STUDENTS
  const fetchStudents = async () => {
    if (!token) return;

    try {
      const response = await axios.get(
        STUDENT_API,
        authConfig
      );

      setStudents(response.data.data || []);

    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setMessage("Session expired. Please log in again.");
      } else {
        setMessage("Unable to fetch student records.");
      }
    }
  };

  // LOAD STUDENTS AFTER LOGIN
  useEffect(() => {
    if (token) {
      fetchStudents();
    }
  }, [token]);

  // FORM INPUT CHANGES
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // ADD OR UPDATE STUDENT
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (editingId) {
        await axios.patch(
          `${STUDENT_API}/${editingId}`,
          form,
          authConfig
        );

        setMessage("Student updated successfully!");

      } else {
        await axios.post(
          STUDENT_API,
          form,
          authConfig
        );

        setMessage("Student added successfully!");
      }

      setForm({
        name: "",
        rollNumber: "",
        email: ""
      });

      setEditingId(null);

      await fetchStudents();

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  // EDIT STUDENT
  const handleEdit = (student) => {
    setForm({
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email
    });

    setEditingId(student._id);
    setMessage("");
  };

  // CANCEL EDITING
  const handleCancel = () => {
    setEditingId(null);

    setForm({
      name: "",
      rollNumber: "",
      email: ""
    });

    setMessage("");
  };

  // DELETE STUDENT
  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this student?"
      )
    ) {
      return;
    }

    try {
      await axios.delete(
        `${STUDENT_API}/${id}`,
        authConfig
      );

      setMessage("Student deleted successfully!");

      if (editingId === id) {
        handleCancel();
      }

      await fetchStudents();

    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Unable to delete student."
      );
    }
  };

  // LOGIN AND REGISTRATION PAGE
  if (!token) {
    return (
      <div className="app">

        <header>
          <h1>Student Management System</h1>
          <p>Welcome! Please continue to your account.</p>
        </header>

        <main>
          <section className="form-card">

            <h2>
              {isRegister
                ? "Student Registration"
                : "Account Login"}
            </h2>

            {isRegister ? (

              // REGISTRATION FORM
              <form onSubmit={handleRegister}>

                <input
                  type="text"
                  placeholder="Student Name"
                  value={registerData.name}
                  onChange={(e) =>
                    setRegisterData({
                      ...registerData,
                      name: e.target.value
                    })
                  }
                  required
                />

                <input
                  type="email"
                  placeholder="Email Address"
                  value={registerData.email}
                  onChange={(e) =>
                    setRegisterData({
                      ...registerData,
                      email: e.target.value
                    })
                  }
                  required
                />

                <input
                  type="password"
                  placeholder="Create Password"
                  value={registerData.password}
                  onChange={(e) =>
                    setRegisterData({
                      ...registerData,
                      password: e.target.value
                    })
                  }
                  minLength={6}
                  required
                />

                <input
                  type="password"
                  placeholder="Confirm Password"
                  value={registerData.confirmPassword}
                  onChange={(e) =>
                    setRegisterData({
                      ...registerData,
                      confirmPassword: e.target.value
                    })
                  }
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "Registering..."
                    : "Create Account"}
                </button>

              </form>

            ) : (

              // LOGIN FORM
              <form onSubmit={handleLogin}>

                <input
                  type="email"
                  placeholder="Email Address"
                  value={credentials.email}
                  onChange={(e) =>
                    setCredentials({
                      ...credentials,
                      email: e.target.value
                    })
                  }
                  required
                />

                <input
                  type="password"
                  placeholder="Password"
                  value={credentials.password}
                  onChange={(e) =>
                    setCredentials({
                      ...credentials,
                      password: e.target.value
                    })
                  }
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Logging in..." : "Login"}
                </button>

              </form>

            )}

            {message && (
              <p className="message">{message}</p>
            )}

            <p>
              {isRegister
                ? "Already have an account?"
                : "New student? Create an account."}
            </p>

            <button
              type="button"
              className="cancel"
              onClick={() => {
                setIsRegister(!isRegister);
                setMessage("");
              }}
            >
              {isRegister
                ? "Back to Login"
                : "Register Now"}
            </button>

          </section>
        </main>

      </div>
    );
  }

  // STUDENT DASHBOARD
  return (
    <div className="app">

      <header>
        <h1>Student Management System</h1>
        <p>Manage your student records easily</p>

        <button onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main>

        {/* ADD OR EDIT STUDENT */}

        <section className="form-card">

          <h2>
            {editingId
              ? "Edit Student"
              : "Add New Student"}
          </h2>

          <form onSubmit={handleSubmit}>

            <input
              type="text"
              name="name"
              placeholder="Student Name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="rollNumber"
              placeholder="Roll Number"
              value={form.rollNumber}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={form.email}
              onChange={handleChange}
              required
            />

            <button
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : editingId
                  ? "Update Student"
                  : "Add Student"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel"
                onClick={handleCancel}
              >
                Cancel
              </button>
            )}

          </form>

          {message && (
            <p className="message">{message}</p>
          )}

        </section>

        {/* STUDENT RECORDS */}

        <section className="table-card">

          <h2>
            Student Records ({students.length})
          </h2>

          <div className="table-wrapper">

            <table>

              <thead>
                <tr>
                  <th>Name</th>
                  <th>Roll Number</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {students.map((student) => (

                  <tr key={student._id}>

                    <td>{student.name}</td>

                    <td>{student.rollNumber}</td>

                    <td>{student.email}</td>

                    <td>

                      <button
                        onClick={() => handleEdit(student)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete"
                        onClick={() =>
                          handleDelete(student._id)
                        }
                      >
                        Delete
                      </button>

                    </td>

                  </tr>

                ))}

                {students.length === 0 && (
                  <tr>
                    <td colSpan="4">
                      No students found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

      </main>

    </div>
  );
}

export default App;
