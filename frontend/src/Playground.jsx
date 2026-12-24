
import { useState } from "react";
import "./Playground.css";

function Playground() {
  const [systemPrompt, setSystemPrompt] = useState(
    "You are a helpful AI assistant."
  );
  const [userPrompt, setUserPrompt] = useState("");
  const [model, setModel] = useState("gpt-4o-mini");
  const [temperature, setTemperature] = useState(0.7);
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
const handleRun = async () => {
  if (!userPrompt.trim()) {
    setResponse("Please enter a prompt first.");
    return;
  }

  setLoading(true);
  setResponse("");

  try {
    const res = await fetch("https://promptbench-nkgw.onrender.com/api/playground", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        system_prompt: systemPrompt,
        user_prompt: userPrompt,
        model: model,
        temperature: temperature,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.detail || "Something went wrong");
    }

    setResponse(data.response);

  } catch (error) {
    setResponse("Error: " + error.message);
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="playground">
      <div className="playground-header">
        <span className="playground-tag">AI WORKSPACE</span>
        <h1>Playground</h1>
        <p>Experiment with prompts and model configurations.</p>
      </div>

      <div className="playground-layout">
        <div className="playground-editor">
          <div className="playground-card">
            <h2>Model Configuration</h2>

            <label>Select Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              <option value="gpt-4o-mini">GPT-4o Mini</option>
              <option value="gpt-4o">GPT-4o</option>
            </select>

            <div className="temperature-heading">
              <label>Temperature</label>
              <span>{temperature}</span>
            </div>

            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={temperature}
              onChange={(e) =>
                setTemperature(Number(e.target.value))
              }
            />
          </div>

          <div className="playground-card">
            <h2>System Prompt</h2>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="Define the AI's role..."
            />
          </div>

          <div className="playground-card">
            <h2>User Prompt</h2>
            <textarea
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Enter your prompt here..."
            />

            <div className="playground-footer">
              <span>{userPrompt.length} characters</span>
              <button onClick={handleRun} disabled={loading}>
                     {loading ? "Generating..." : "Run Prompt â†’"}
              </button>
            </div>
          </div>
        </div>

        <div className="playground-card response-card">
          <h2>AI Response</h2>

          {response ? (
            <div className="response-content">
              {response}
            </div>
          ) : (
            <div className="response-empty">
              <div className="response-icon">âœ¦</div>
              <h3>Ready to experiment?</h3>
              <p>
                Enter a prompt and click Run Prompt
                to begin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Playground;

