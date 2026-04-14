import { FormEvent, useEffect, useMemo, useState } from 'react';
import { clearToken, createProject, fetchProject, fetchProjects, getToken, login, register, updateProject, updateTask } from './api';
import type { Project, Task, TaskPriority, TaskStatus, User } from './types';

const STATUS_OPTIONS: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'DONE'];
const PRIORITY_OPTIONS: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

function fieldLabel(label: string) {
  return label.toUpperCase();
}

function prettyStatus(status: TaskStatus) {
  return status.replace('_', ' ');
}

function prettyPriority(priority: TaskPriority) {
  return priority.toLowerCase();
}

function App() {
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeView, setActiveView] = useState<'login' | 'register' | 'dashboard' | 'project'>('login');
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  const [credentials, setCredentials] = useState({ email: '', password: '', name: '' });
  const [projectForm, setProjectForm] = useState({ name: '', description: '' });
  const [projectEdit, setProjectEdit] = useState({ name: '', description: '' });
  const [taskEditField, setTaskEditField] = useState<Record<string, Partial<Pick<Task, 'status' | 'priority' | 'due_date'>>> >({});

  const isAuthenticated = useMemo(() => tokenLoaded && Boolean(getToken()), [tokenLoaded]);

  useEffect(() => {
    setTokenLoaded(true);
    if (getToken()) {
      setActiveView('dashboard');
      loadProjects();
    }
  }, []);

  async function loadProjects() {
    try {
      const data = await fetchProjects();
      setProjects(data.projects);
      setError('');
      setActiveView('dashboard');
    } catch (err: any) {
      setError(err?.error || 'Unable to load projects');
    }
  }

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const data = await login(credentials.email, credentials.password);
      localStorage.setItem('greening-assessment-token', data.token);
      setUser(data.user);
      setActiveView('dashboard');
      setCredentials({ email: '', password: '', name: '' });
      await loadProjects();
      setSuccess('Logged in successfully.');
    } catch (err: any) {
      setError(err?.error || 'Invalid login credentials');
    }
  }

  async function handleRegister(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const data = await register(credentials.name, credentials.email, credentials.password);
      localStorage.setItem('greening-assessment-token', data.token);
      setUser(data.user);
      setCredentials({ email: '', password: '', name: '' });
      await loadProjects();
      setSuccess('Account created and signed in.');
    } catch (err: any) {
      if (err?.fields) {
        setError(Object.values(err.fields).join(' • '));
      } else {
        setError(err?.error || 'Registration failed');
      }
    }
  }

  async function handleCreateProject(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    try {
      const project = await createProject(projectForm.name, projectForm.description || null);
      setProjects((prev) => [project, ...prev]);
      setProjectForm({ name: '', description: '' });
      setSuccess('Project created successfully.');
    } catch (err: any) {
      setError(err?.error || 'Unable to create project');
    }
  }

  async function openProject(projectId: string) {
    setError('');
    try {
      const project = await fetchProject(projectId);
      setSelectedProject(project);
      setProjectEdit({ name: project.name, description: project.description || '' });
      setActiveView('project');
    } catch (err: any) {
      setError(err?.error || 'Unable to load project');
    }
  }

  async function saveProject() {
    if (!selectedProject) return;
    setError('');
    setSuccess('');
    try {
      const updated = await updateProject(selectedProject.id, {
        name: projectEdit.name,
        description: projectEdit.description || null
      });
      setSelectedProject(updated);
      setProjects((list) => list.map((project) => (project.id === updated.id ? updated : project)));
      setSuccess('Project details updated.');
    } catch (err: any) {
      setError(err?.error || 'Unable to update project');
    }
  }

  async function handleTaskChange(task: Task, field: 'status' | 'priority' | 'due_date', value: string) {
    setError('');
    setSuccess('');
    const update = { [field]: value } as const;
    setTaskEditField((prev) => ({ ...prev, [task.id]: { ...prev[task.id], [field]: value } }));
    try {
      const updated = await updateTask(task.id, {
        ...((field === 'due_date' && value === '') ? { due_date: null } : { [field]: value })
      });
      if (!selectedProject) return;
      setSelectedProject({ ...selectedProject, tasks: selectedProject.tasks.map((item) => (item.id === updated.id ? updated : item)) });
      setSuccess('Task saved.');
    } catch (err: any) {
      setError(err?.error || 'Unable to update task');
    }
  }

  function handleLogout() {
    clearToken();
    setUser(null);
    setSelectedProject(null);
    setProjects([]);
    setActiveView('login');
    setSuccess('Signed out successfully.');
  }

  const welcomeText = user ? `${user.name}'s workspace` : 'Greening Assessment Dashboard';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">PROJECT HUB</p>
          <h1>Greening Assessment</h1>
          <p className="subtitle">A bright responsive dashboard for your backend projects and tasks.</p>
        </div>
        {isAuthenticated && (
          <button className="button button-secondary" onClick={handleLogout}>Sign Out</button>
        )}
      </header>

      {error && <div className="notification notification-error">{error}</div>}
      {success && <div className="notification notification-success">{success}</div>}

      {!isAuthenticated && (
        <section className="auth-grid">
          <article className="glass-card">
            <h2>Sign in</h2>
            <form onSubmit={handleLogin}>
              <label>
                <span>{fieldLabel('Email')}</span>
                <input
                  type="email"
                  value={credentials.email}
                  onChange={(e) => setCredentials((prev) => ({ ...prev, email: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span>{fieldLabel('Password')}</span>
                <input
                  type="password"
                  value={credentials.password}
                  onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
              </label>
              <button className="button button-primary" type="submit">Log in</button>
            </form>
          </article>

          <article className="glass-card glass-card-alt">
            <h2>Create account</h2>
            <form onSubmit={handleRegister}>
              <label>
                <span>{fieldLabel('Name')}</span>
                <input
                  type="text"
                  value={credentials.name}
                  onChange={(e) => setCredentials((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span>{fieldLabel('Email')}</span>
                <input
                  type="email"
                  value={credentials.email}
                  onChange={(e) => setCredentials((prev) => ({ ...prev, email: e.target.value }))}
                  required
                />
              </label>
              <label>
                <span>{fieldLabel('Password')}</span>
                <input
                  type="password"
                  value={credentials.password}
                  onChange={(e) => setCredentials((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
              </label>
              <button className="button button-tertiary" type="submit">Register</button>
            </form>
          </article>
        </section>
      )}

      {isAuthenticated && activeView === 'dashboard' && (
        <main className="content-grid">
          <section className="glass-card wide-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Welcome back</p>
                <h2>{welcomeText}</h2>
              </div>
            </div>
            <form className="project-form" onSubmit={handleCreateProject}>
              <div className="field-row">
                <label>
                  <span>New project</span>
                  <input
                    value={projectForm.name}
                    onChange={(e) => setProjectForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Project name"
                    required
                  />
                </label>
                <label>
                  <span>Description</span>
                  <input
                    value={projectForm.description}
                    onChange={(e) => setProjectForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Short synopsis"
                  />
                </label>
                <button className="button button-primary" type="submit">Add project</button>
              </div>
            </form>
          </section>

          <section className="glass-card">
            <div className="panel-heading">
              <h3>Your projects</h3>
              <span>{projects.length} active</span>
            </div>
            <div className="project-list">
              {projects.length === 0 ? (
                <p className="empty-state">No projects found yet. Create one to get started.</p>
              ) : (
                projects.map((project) => (
                  <article key={project.id} className="project-card">
                    <div>
                      <h4>{project.name}</h4>
                      <p>{project.description || 'No description provided.'}</p>
                    </div>
                    <button className="button button-secondary" onClick={() => openProject(project.id)}>
                      Open
                    </button>
                  </article>
                ))
              )}
            </div>
          </section>
        </main>
      )}

      {isAuthenticated && activeView === 'project' && selectedProject && (
        <main className="content-grid">
          <section className="glass-card wide-card">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Project details</p>
                <h2>{selectedProject.name}</h2>
              </div>
              <button className="button button-secondary" onClick={() => setActiveView('dashboard')}>Back</button>
            </div>
            <div className="project-detail-card">
              <label>
                <span>Name</span>
                <input
                  value={projectEdit.name}
                  onChange={(e) => setProjectEdit((prev) => ({ ...prev, name: e.target.value }))}
                />
              </label>
              <label>
                <span>Description</span>
                <textarea
                  value={projectEdit.description}
                  onChange={(e) => setProjectEdit((prev) => ({ ...prev, description: e.target.value }))}
                />
              </label>
              <button className="button button-primary" onClick={saveProject}>Save changes</button>
            </div>
          </section>

          <section className="glass-card">
            <div className="panel-heading">
              <div>
                <h3>Tasks</h3>
                <span>{selectedProject.tasks.length} total</span>
              </div>
            </div>
            {selectedProject.tasks.length === 0 ? (
              <p className="empty-state">This project has no tasks yet. Tasks can be managed from the backend or seeded data.</p>
            ) : (
              <div className="task-grid">
                {selectedProject.tasks.map((task) => (
                  <article key={task.id} className="task-card">
                    <div className="task-card-header">
                      <h4>{task.title}</h4>
                      <span className="task-chip">{task.assignee?.name || 'Unassigned'}</span>
                    </div>
                    <p>{task.description || 'No description'}</p>
                    <div className="task-fields">
                      <label>
                        <span>Status</span>
                        <select
                          value={taskEditField[task.id]?.status ?? task.status}
                          onChange={(e) => handleTaskChange(task, 'status', e.target.value)}
                        >
                          {STATUS_OPTIONS.map((option) => (
                            <option key={option} value={option}>{prettyStatus(option)}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Priority</span>
                        <select
                          value={taskEditField[task.id]?.priority ?? task.priority}
                          onChange={(e) => handleTaskChange(task, 'priority', e.target.value)}
                        >
                          {PRIORITY_OPTIONS.map((option) => (
                            <option key={option} value={option}>{prettyPriority(option)}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Due date</span>
                        <input
                          type="date"
                          value={taskEditField[task.id]?.due_date ?? (task.due_date ? task.due_date.slice(0, 10) : '')}
                          onChange={(e) => handleTaskChange(task, 'due_date', e.target.value)}
                        />
                      </label>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
