import { readFile, writeFile } from 'node:fs/promises';
import { analyzeEngineeringThread } from './engineering-thread.mjs';

const [requestPath, outputPrefix] = process.argv.slice(2);
if (!requestPath || !outputPrefix) throw new Error('Usage: node compute/fea/cli.mjs REQUEST.json OUTPUT_PREFIX');
const { frd, inpText, ...result } = await analyzeEngineeringThread(JSON.parse(await readFile(requestPath, 'utf8')));
await writeFile(outputPrefix + '.inp', inpText, { flag: 'wx' });
if (frd) await writeFile(outputPrefix + '.frd', frd, { flag: 'wx' });
await writeFile(outputPrefix + '.json', JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
if (result.receipt.status === 'FAILED') process.exitCode = 1;
