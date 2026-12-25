import { runCases } from './run-cases';

runCases('C-2', (check) => check.briefs.length === 1 && check.briefs[0] === 'c-2');
