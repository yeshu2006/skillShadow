import axios from 'axios';
import { env } from '../../config/env.js';

export function isJudge0Configured() {
  return Boolean(env.judge0.apiUrl);
}

/**
 * Optional isolated remote execution via Judge0 CE (language_id 63 = Node.js JavaScript).
 * Never executes arbitrary code inside the Express server process.
 */
export async function runInJudge0({ sourceCode, stdin = '' }) {
  if (!isJudge0Configured()) {
    return {
      configured: false,
      executed: false,
      reason: 'JUDGE0_API_URL is not configured.',
    };
  }

  const headers = { 'Content-Type': 'application/json' };
  if (env.judge0.apiKey) {
    headers['X-RapidAPI-Key'] = env.judge0.apiKey;
  }

  const url = `${env.judge0.apiUrl.replace(/\/$/, '')}/submissions?base64_encoded=false&wait=true`;
  const response = await axios.post(
    url,
    {
      language_id: 63,
      source_code: sourceCode,
      stdin,
    },
    { headers, timeout: 15000 }
  );

  return {
    configured: true,
    executed: true,
    stdout: response.data?.stdout || '',
    stderr: response.data?.stderr || response.data?.compile_output || '',
    status: response.data?.status?.description || 'Unknown',
    time: response.data?.time || '0',
  };
}
