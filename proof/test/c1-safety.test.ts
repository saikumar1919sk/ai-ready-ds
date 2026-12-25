import { runCases } from './run-cases';

runCases('C-1, safety', (check) => check.id.startsWith('s-') && check.briefs[0] === 'c-1');
