type StepProgressProps = {
  step: number;
};

const steps = [1, 2, 3, 4];

export function StepProgress({ step }: StepProgressProps) {
  return (
    <>
      <div className="step-progress" aria-hidden="true">
        {steps.map((number) => (
          <span key={number} className={number <= step ? "step-done" : undefined} />
        ))}
      </div>
      <p className="step-label">
        Step {step} of {steps.length}
      </p>
    </>
  );
}
