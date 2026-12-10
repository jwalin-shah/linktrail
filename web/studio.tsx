import { useState } from "react";
import "./studio.css";

type Prediction = "continue" | "check";

const commonSteps = [
  { title: "Observe the cup", object: "Cup on the table", action: "Locate the cup and plan a grasp." },
  { title: "Close the gripper", object: "Cup between the fingers", action: "Close the gripper around the cup." },
  { title: "The cup slips", object: "Cup on the table, outside the gripper", action: "The gripper closes but loses the cup." },
];

export function Studio({ disabled, savePrediction, askQuestion, sourceContext }: {
  disabled: boolean;
  savePrediction: (question: string, answer: string) => void;
  askQuestion: (question: string) => void;
  sourceContext?: { title: string; page?: number; open: () => void; practice: () => void };
}) {
  const [step, setStep] = useState(0);
  const [verifierEnabled, setVerifierEnabled] = useState(true);
  const [threshold, setThreshold] = useState(65);
  const [chunkLength, setChunkLength] = useState(3);
  const [prediction, setPrediction] = useState<Prediction | "">("");
  const [revealed, setRevealed] = useState(false);
  // A fixed invented signal keeps the threshold exercise reproducible.
  const signal = 72;
  const intervention = verifierEnabled && signal >= threshold;
  const outcome = intervention ? "check" : "continue";
  const displayed = step < commonSteps.length ? commonSteps[step] : intervention
    ? { title: "Check and retry", object: "Cup remains on the table", action: "The robot checks for the cup and attempts another grasp." }
    : { title: "Continue the sequence", object: "Cup remains on the table", action: "The empty gripper moves toward the tray." };

  function reset() {
    setStep(0);
    setPrediction("");
    setRevealed(false);
  }

  function updateThreshold(value: number) {
    setThreshold(value);
    reset();
  }

  const question = `In the synthetic failed-grasp example, what happens after the cup slips with verification ${verifierEnabled ? "enabled" : "disabled"}, an intervention threshold of ${threshold}%, and a chunk of ${chunkLength} planned actions after the failure?`;
  const answer = prediction === "check" ? "The robot checks and retries the grasp." : "The robot continues toward the tray.";

  return <div className="view-panel studio" aria-label="Research Studio">
    <p className="kind">Synthetic teaching example</p>
    <h1>What happens after a failed grasp?</h1>
    <p>This invented trace shows how an intervention threshold can change a proposed sequence. It is not robot telemetry or a measured result.</p>
    {sourceContext && <div className="button-row" aria-label="Source and interview practice">
      <button type="button" className="text-link" disabled={disabled} onClick={sourceContext.open}>
        {sourceContext.title}{sourceContext.page ? ` · Page ${sourceContext.page}` : ""}
      </button>
      <button type="button" className="button-secondary" disabled={disabled} onClick={sourceContext.practice}>Practice this in an interview</button>
    </div>}

    <div className="studio-layout">
      <section className="card" aria-labelledby="studio-settings">
        <h2 id="studio-settings">Explore the assumptions</h2>
        <label className="studio-toggle"><input type="checkbox" checked={verifierEnabled}
          onChange={(event) => { setVerifierEnabled(event.target.checked); reset(); }} /> Enable verifier</label>
        <label htmlFor="studio-threshold">Intervention threshold: {threshold}%</label>
        <input id="studio-threshold" type="range" min="0" max="100" step="5" value={threshold}
          disabled={!verifierEnabled} onChange={(event) => updateThreshold(Number(event.target.value))} />
        <p>The invented risk signal is {signal}%. In this example, the verifier intervenes when the signal meets or exceeds the threshold.</p>
      </section>

      <section className="card" aria-labelledby="studio-step-title">
        <p className="kind">Step {step + 1} of 4</p>
        <h2 id="studio-step-title" aria-live="polite">{displayed.title}</h2>
        <dl className="studio-details">
          <div><dt>Object state</dt><dd>{displayed.object}</dd></div>
          <div><dt>Robot action</dt><dd>{displayed.action}</dd></div>
        </dl>
        {step === 2 && <>
          <fieldset className="studio-prediction">
            <legend>Predict the next action</legend>
            <label><input type="radio" name="studio-prediction" value="continue" checked={prediction === "continue"}
              onChange={() => { setPrediction("continue"); setRevealed(false); }} /> Continue toward the tray</label>
            <label><input type="radio" name="studio-prediction" value="check" checked={prediction === "check"}
              onChange={() => { setPrediction("check"); setRevealed(false); }} /> Check and retry the grasp</label>
          </fieldset>
          <div className="button-row">
            <button type="button" className="button-primary" disabled={!prediction} onClick={() => setRevealed(true)}>Reveal</button>
            <button type="button" className="button-secondary" disabled={!prediction || disabled}
              onClick={() => savePrediction(question, answer)}>Review and save prediction</button>
          </div>
          {revealed && <p role="status">{prediction === outcome ? "Your prediction matches this illustrative trace." : "This illustrative trace takes a different path."} Continue to see the next step.</p>}
        </>}
        <div className="button-row">
          <button type="button" className="button-secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</button>
          <button type="button" className="button-primary" disabled={step === 3 || (step === 2 && !revealed)} onClick={() => setStep(step + 1)}>Next step</button>
          <button type="button" className="button-secondary" onClick={reset}>Start over</button>
        </div>
      </section>
      <section className="card">
        <h2>Compare action chunks</h2>
        <p>In this synthetic example, the cup slips just before a chunk of planned actions. Without a check, the robot executes the whole chunk with an empty gripper. An intervening verifier checks immediately at the slip.</p>
        <label htmlFor="studio-chunk">Planned actions after the slip: {chunkLength}</label>
        <input id="studio-chunk" type="range" min="1" max="6" step="1" value={chunkLength}
          onChange={(event) => setChunkLength(Number(event.target.value))} />
        <div className="studio-comparison" aria-label="Synthetic action chunk comparison">
          {[
            { label: "Without verification", count: chunkLength },
            { label: "Current verifier settings", count: intervention ? 0 : chunkLength },
          ].map(({ label, count }) => <div className="studio-comparison-row" key={label}>
            <strong>{label}</strong>
            <div className="studio-action-dots" aria-hidden="true">
              {Array.from({ length: chunkLength }, (_, index) => <span key={index} className={index < count ? "uncorrected" : "stopped"} />)}
            </div>
            <span>{count} {count === 1 ? "action" : "actions"} continue uncorrected</span>
          </div>)}
        </div>
        <p>These counts illustrate the stated assumptions, not measured robot behavior. Real outcomes depend on sensing, policy behavior, and the environment.</p>
        <button type="button" className="button-secondary" disabled={disabled}
          onClick={() => askQuestion(`Explain the assumptions and limitations of this synthetic failed-grasp example. Compare ${chunkLength} planned actions after the slip with verification ${verifierEnabled ? "enabled" : "disabled"} at a threshold of ${threshold}%, and suggest how to test the idea using real evidence. Treat the 72% risk signal as invented.`)}>Discuss with ChatGPT</button>
        <p>Trace settings are temporary. You can review and save a prediction as a practice answer.</p>
      </section>
    </div>
  </div>;
}
