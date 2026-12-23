import { useEffect, useState } from "react";
import "./Dashboard.css";

function Dashboard() {
  const [stats, setStats] = useState({
    totalAnalyzed: 0,
    averageScore: 0,
    improved: 0,
    saved: 0,
  });

  const [activities, setActivities] = useState([]);

  useEffect(() => {
    try {
      const savedStats = JSON.parse(
        localStorage.getItem("promptbench_stats") || "{}"
      );

      const savedActivities = JSON.parse(
        localStorage.getItem("promptbench_activities") || "[]"
      );

      setStats({
        totalAnalyzed: Number(savedStats.totalAnalyzed) || 0,
        averageScore: Number(savedStats.averageScore) || 0,
        improved: Number(savedStats.improved) || 0,
        saved: Number(savedStats.saved) || 0,
      });

      setActivities(
        Array.isArray(savedActivities) ? savedActivities.slice(0, 5) : []
      );
    } catch (error) {
      console.error("Dashboard data error:", error);
    }
  }, []);

  const score = stats.averageScore;

  const scoreLabel =
    score >= 80
      ? "Excellent"
      : score >= 60
      ? "Good"
      : score >= 40
      ? "Average"
      : score > 0
      ? "Needs Improvement"
      : "No data yet";

  return (
    <div className="dashboard-page">

      <div className="dashboard-header">
        <div>
          <span className="dashboard-eyebrow">
            WORKSPACE OVERVIEW
          </span>

          <h1>Dashboard</h1>

          <p>
            Track your prompt engineering performance and activity.
          </p>
        </div>

        <div className="dashboard-status">
          <span className="status-dot"></span>
          AI Engine Connected
        </div>
      </div>

      <div className="dashboard-stats">

        <div className="stat-card">
          <div className="stat-top">
            <span>Total Prompts Analyzed</span>
            <div className="stat-icon purple">✦</div>
          </div>

          <h2>{stats.totalAnalyzed}</h2>
          <p>Prompts evaluated by AI</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Average Quality Score</span>
            <div className="stat-icon blue">◎</div>
          </div>

          <h2>{stats.totalAnalyzed > 0 ? `${score}/100` : "—"}</h2>
          <p>{scoreLabel}</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Prompts Improved</span>
            <div className="stat-icon green">↗</div>
          </div>

          <h2>{stats.improved}</h2>
          <p>AI optimized prompts</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Saved Prompts</span>
            <div className="stat-icon orange">▣</div>
          </div>

          <h2>{stats.saved}</h2>
          <p>Your prompt collection</p>
        </div>

      </div>

      <div className="dashboard-main-grid">

        <section className="dashboard-panel">
          <div className="panel-header">
            <div>
              <h2>Prompt Quality Overview</h2>
              <p>Your overall prompt performance.</p>
            </div>
          </div>

          <div className="quality-overview">
            <div className="quality-ring">
              <svg viewBox="0 0 150 150">
                <circle
                  className="ring-background"
                  cx="75"
                  cy="75"
                  r="60"
                />

                <circle
                  className="ring-progress"
                  cx="75"
                  cy="75"
                  r="60"
                  style={{
                    strokeDasharray: `${(Math.min(100, Math.max(0, score)) / 100) * 377} 377`,
                  }}
                />
              </svg>

              <div className="ring-content">
                <strong>
                  {stats.totalAnalyzed > 0 ? score : "—"}
                </strong>
                <span>OUT OF 100</span>
              </div>
            </div>

            <div className="quality-description">
              <h3>{scoreLabel}</h3>

              <p>
                {stats.totalAnalyzed > 0
                  ? "Your average prompt quality score based on completed analyses."
                  : "Start analyzing prompts to see your quality performance here."}
              </p>

              <div className="overview-detail">
                <span>Total analyses</span>
                <strong>{stats.totalAnalyzed}</strong>
              </div>

              <div className="overview-detail">
                <span>Prompts improved</span>
                <strong>{stats.improved}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="panel-header">
            <div>
              <h2>Quick Overview</h2>
              <p>Your workspace summary.</p>
            </div>
          </div>

          <div className="quick-overview-list">
            <div className="quick-item">
              <div className="quick-icon purple">✦</div>
              <div>
                <strong>Prompt Doctor</strong>
                <span>AI prompt analysis</span>
              </div>
              <span className="quick-tag">Available</span>
            </div>

            <div className="quick-item">
              <div className="quick-icon blue">⌘</div>
              <div>
                <strong>AI Playground</strong>
                <span>Test AI prompts</span>
              </div>
              <span className="quick-tag">Available</span>
            </div>

            <div className="quick-item">
              <div className="quick-icon green">▣</div>
              <div>
                <strong>Prompt Library</strong>
                <span>Save your prompts</span>
              </div>
              <span className="quick-tag">Workspace</span>
            </div>

            <div className="quick-item">
              <div className="quick-icon orange">⚙</div>
              <div>
                <strong>Experiments</strong>
                <span>Compare prompt versions</span>
              </div>
              <span className="quick-tag">Workspace</span>
            </div>
          </div>
        </section>

      </div>

      <section className="dashboard-panel recent-activity-panel">
        <div className="panel-header">
          <div>
            <h2>Recent Activity</h2>
            <p>Your latest PromptBench activities.</p>
          </div>

          <span className="activity-count">
            {activities.length} activities
          </span>
        </div>

        {activities.length === 0 ? (
          <div className="activity-empty">
            <div className="activity-empty-icon">◷</div>
            <h3>No activity yet</h3>
            <p>
              Your prompt analyses and saved activities
              will appear here.
            </p>
          </div>
        ) : (
          <div className="activity-list">
            {activities.map((activity, index) => (
              <div className="activity-item" key={activity.id || index}>
                <div className="activity-marker">✦</div>

                <div className="activity-info">
                  <strong>
                    {activity.title || "Prompt activity"}
                  </strong>

                  <span>
                    {activity.description || "Activity completed"}
                  </span>
                </div>

                <div className="activity-meta">
                  {activity.score !== undefined && (
                    <strong>{activity.score}/100</strong>
                  )}

                  <span>
                    {activity.date || "Recently"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="dashboard-footer">
        <span>PromptBench</span>
        <span>AI-powered Prompt Engineering Workspace</span>
      </div>

    </div>
  );
}

export default Dashboard;

