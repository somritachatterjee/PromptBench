
import { useState } from "react";
import "./PromptDoctor.css";

function PromptDoctor() {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const analyzePrompt = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt first.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");
    setCopied(false);

    try {
      const response = await fetch(
        "https://promptbench-nkgw.onrender.com/api/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ prompt }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Analysis failed.");
      }

      if (!data.success || !data.analysis) {
        throw new Error("Invalid response from backend.");
      }

      setResult(data.analysis);
    } catch (err) {
      console.error("PROMPT DOCTOR ERROR:", err);
      setError(err.message || "Could not connect to backend.");
    } finally {
      setLoading(false);
    }
  };

  const copyImprovedPrompt = async () => {
    if (!result?.improved_prompt) return;

    try {
      await navigator.clipboard.writeText(result.improved_prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError("Could not copy prompt. Please copy it manually.");
    }
  };

  const getScoreLabel = (score) => {
    if (score >= 80) return "Excellent";
    if (score >= 60) return "Good";
    if (score >= 40) return "Average";
    if (score >= 20) return "Needs Improvement";
    return "Poor";
  };

  return (
    <div className="doctor-page">

      <header className="doctor-header">
        <span className="doctor-eyebrow">
          PROMPT ENGINEERING
        </span>

        <h1>Prompt Doctor</h1>

        <p>
          Analyze your prompt, identify weaknesses and improve it with AI.
        </p>
      </header>

      <div className="doctor-grid">

        <section className="prompt-input-card">
          <div className="card-header">
            <div>
              <h2>Your Prompt</h2>
              <p>Enter the prompt you want to analyze.</p>
            </div>
            <span className="doctor-card-icon">	Edit</span>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Example: Write a LinkedIn post about artificial intelligence..."
          />

          <div className="input-footer">
            <span>{prompt.length} characters</span>

            <button
              onClick={analyzePrompt}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Analyze Prompt 	->"}
            </button>
          </div>

          {error && (
            <div className="doctor-error">
              {error}
            </div>
          )}
        </section>

        <section className="analysis-card">
          <div className="card-header">
            <div>
              <h2>Prompt Quality</h2>
              <p>Your AI-powered analysis.</p>
            </div>
            <span className="doctor-card-icon">	*</span>
          </div>

          {loading ? (
            <div className="empty-analysis">
              <div className="loading-spinner"></div>
              <h3>Analyzing your prompt...</h3>
              <p>AI is evaluating your prompt. Please wait.</p>
            </div>
          ) : !result ? (
            <div className="empty-analysis">
              <div className="empty-icon">	*</div>
              <h3>No analysis yet</h3>
              <p>
                Enter a prompt and click Analyze Prompt
                to evaluate its quality.
              </p>
            </div>
          ) : (
            <div className="analysis-result">

              <div className="overall-score-card">
                <div>
                  <span className="score-label">
                    OVERALL QUALITY SCORE
                  </span>

                  <h1>{result.overall_score}<span>/100</span></h1>

                  <p>
                    {getScoreLabel(result.overall_score)}
                  </p>
                </div>

                <div className="score-circle">
                  <svg viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      className="score-circle-bg"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      className="score-circle-progress"
                      style={{
                        strokeDasharray: `${(Math.min(100, Math.max(0, result.overall_score)) / 100) * 301.6} 301.6`
                      }}
                    />
                  </svg>

                  <strong>{result.overall_score}%</strong>
                </div>
              </div>

              <h3 className="section-heading">
                Category Scores
              </h3>

              <div className="category-scores">
                {Object.entries(result.scores || {}).map(
                  ([name, score]) => (
                    <div className="score-item" key={name}>
                      <div className="score-item-heading">
                        <strong>
                          {name.replaceAll("_", " ").toUpperCase()}
                        </strong>
                        <span>{score}/100</span>
                      </div>

                      <div className="score-bar">
                        <div
                          className="score-bar-fill"
                          style={{
                            width: `${Math.min(100, Math.max(0, score))}%`
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>

              <div className="result-section">
                <h3>Weaknesses</h3>

                <ul className="result-list weakness-list">
                  {(result.weaknesses || []).map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="result-section">
                <h3>Improvement Suggestions</h3>

                <ul className="result-list suggestion-list">
                  {(result.suggestions || []).map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="result-section">
                <div className="improved-prompt-header">
                  <h3>Improved Prompt</h3>

                  <button onClick={copyImprovedPrompt}>
                    {copied ? "	OK Copied!" : "Copy Prompt"}
                  </button>
                </div>

                <div className="result-prompt">
                  {result.improved_prompt}
                </div>
              </div>

            </div>
          )}
        </section>

      </div>

      <section className="quality-section">
        <h2>What PromptBench analyzes</h2>

        <div className="quality-grid">

          <div className="quality-item">
            <span>01</span>
            <strong>Clarity</strong>
            <p>Is the instruction clear?</p>
          </div>

          <div className="quality-item">
            <span>02</span>
            <strong>Context</strong>
            <p>Does AI have enough information?</p>
          </div>

          <div className="quality-item">
            <span>03</span>
            <strong>Specificity</strong>
            <p>Are the requirements specific?</p>
          </div>

          <div className="quality-item">
            <span>04</span>
            <strong>Constraints</strong>
            <p>Are limitations clearly defined?</p>
          </div>

          <div className="quality-item">
            <span>05</span>
            <strong>Output Format</strong>
            <p>Is the expected format defined?</p>
          </div>

          <div className="quality-item">
            <span>06</span>
            <strong>Role Definition</strong>
            <p>Is the AI's role clearly specified?</p>
          </div>

        </div>
      </section>

    </div>
  );
}

export default PromptDoctor;

