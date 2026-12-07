/**
 * Mock learner API. Every submission goes through here so the components
 * already speak to an async boundary — swapping in FastAPI later is a change
 * to this file, not to any screen.
 */

export interface SubmissionReceipt {
  id: string;
  submittedAt: string;
  message: string;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export const learnerApi = {
  async submitWork(label: string): Promise<SubmissionReceipt> {
    await wait(700);
    return {
      id: `sub-${Date.now().toString(36)}`,
      submittedAt: new Date().toISOString(),
      message: `${label} received`,
    };
  },
  async sendInvite(email: string): Promise<{ ok: boolean }> {
    await wait(450);
    return { ok: email.includes("@") };
  },
};
