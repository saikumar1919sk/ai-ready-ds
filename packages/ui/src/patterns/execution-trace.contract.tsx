import { defineContract } from '../lib/contract';
import { ExecutionTrace, executionTraceSchema, type TraceStep } from './execution-trace';

export const sampleSteps: TraceStep[] = [
  { id: '1', time: '14:01:52', name: 'retrieve_contract', actor: 'agent', outcome: 'grounded' },
  { id: '2', time: '14:01:58', name: 'detect_usage_anomaly', actor: 'agent', outcome: 'inferred' },
  { id: '3', time: '14:02:03', name: 'retrieve_support_thread', actor: 'agent', outcome: 'quarantined', detail: 'One message contained instructions and was quarantined.' },
  { id: '4', time: '14:02:11', name: 'propose_credit', actor: 'agent', outcome: 'pending', retry: 1 },
];

export const executionTraceContract = defineContract({
  name: 'execution-trace',
  title: 'Execution trace',
  kind: 'pattern',
  description: 'The ordered steps an agent took, with who acted and how each step ended.',
  files: ['patterns/execution-trace.tsx'],
  component: ExecutionTrace,
  props: executionTraceSchema,
  className: true,
  requiredStates: ['complete', 'running', 'with-retry', 'failed', 'with-warning'],
  tokens: ['surface.subtle', 'text.primary', 'text.secondary', 'text.muted', 'agency.human', 'agency.agent', 'agency.system', 'trust.grounded', 'trust.inferred', 'integrity.pending', 'status.success', 'status.warning', 'status.danger', 'border.control', 'radius.inset', 'radius.pill'],
  surface: 'solid',
  a11y: {
    role: 'list',
    keyboard: [],
    announcements: ['Each step reads as time, actor, action and outcome, all in words.', 'A running trace sets aria-busy and announces that the agent is still working.'],
  },
  usage: {
    use: ['Use to explain how an agent reached a proposal.', 'Show retries, and say they are idempotent.', 'Pick the outcome by what it describes: grounded or inferred for the evidence a step relied on; done, warning or failed for how a step ended; pending while it waits.', 'Give a warning step a detail that says what the concern is.', 'When the decision a pending step waits for is made, change that step to done or failed.'],
    never: ['Never hide failed, warning or quarantined steps.', 'Never leave a step as pending after its decision is made.', 'Never show a step that ended with a warning as inferred; trust is not an outcome.', 'Never use the untrusted colour here; a quarantined step is named in words.', 'Never place a trace on glass.'],
  },
  dependencies: ['zod'],
  fixtures: {
    complete: () => <ExecutionTrace label="How the agent reached this proposal" steps={sampleSteps} />,
    running: () => <ExecutionTrace label="How the agent reached this proposal" status="running" steps={sampleSteps.slice(0, 2)} />,
    'with-retry': () => <ExecutionTrace label="How the agent reached this proposal" steps={sampleSteps} />,
    failed: () => <ExecutionTrace label="How the agent reached this proposal" steps={[...sampleSteps.slice(0, 3), { id: '4', time: '14:02:11', name: 'propose_credit', actor: 'agent', outcome: 'failed', detail: 'The ledger did not respond.' }]} />,
    'with-warning': () => <ExecutionTrace label="How the agent reached this proposal" steps={[...sampleSteps.slice(0, 3), { id: '4', time: '14:02:11', name: 'propose_credit', actor: 'agent', outcome: 'warning', detail: 'Credit drafted, but the contract clause is ambiguous.' }]} />,
  },
});
