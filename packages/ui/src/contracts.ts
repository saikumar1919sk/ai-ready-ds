import type { Contract } from './lib/contract';
import { badgeContract } from './components/badge.contract';
import { buttonContract } from './components/button.contract';
import { checkboxContract } from './components/checkbox.contract';
import { dataTableContract } from './components/data-table.contract';
import { dialogContract } from './components/dialog.contract';
import { emptyStateContract } from './components/empty-state.contract';
import { formFieldContract } from './components/form-field.contract';
import { inputContract } from './components/input.contract';
import { selectContract } from './components/select.contract';
import { tabsContract } from './components/tabs.contract';
import { textareaContract } from './components/textarea.contract';
import { toastContract } from './components/toast.contract';
import { tooltipContract } from './components/tooltip.contract';
import { confidenceBadgeContract } from './patterns/confidence-badge.contract';
import { citationChipContract } from './patterns/citation-chip.contract';
import { quarantinedContentContract } from './patterns/quarantined-content.contract';
import { executionTraceContract } from './patterns/execution-trace.contract';
import { approvalWorkbenchContract } from './patterns/approval-workbench.contract';
import { auditLogRowContract } from './patterns/audit-log-row.contract';
import { idempotencyBannerContract } from './patterns/idempotency-banner.contract';
import { streamingTextContract } from './patterns/streaming-text.contract';

/** Every contract in the system. The registry, the tests and the lint all read this list. */
export const contracts: readonly Contract[] = [
  buttonContract,
  inputContract,
  textareaContract,
  selectContract,
  checkboxContract,
  badgeContract,
  tooltipContract,
  toastContract,
  dialogContract,
  tabsContract,
  formFieldContract,
  dataTableContract,
  emptyStateContract,
  confidenceBadgeContract,
  citationChipContract,
  quarantinedContentContract,
  executionTraceContract,
  approvalWorkbenchContract,
  auditLogRowContract,
  idempotencyBannerContract,
  streamingTextContract,
];
