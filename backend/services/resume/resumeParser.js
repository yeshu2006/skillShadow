import path from 'path';
import { createRequire } from 'module';
import mammoth from 'mammoth';
import { sanitizePlainText } from '../../utils/sanitize.js';

const require = createRequire(import.meta.url);
const { PDFParse } = require('pdf-parse');

const KNOWN_SKILL_KEYWORDS = [
  { canonical: 'HTML5', aliases: ['html', 'html5'] },
  { canonical: 'CSS3', aliases: ['css', 'css3', 'flexbox', 'grid'] },
  { canonical: 'JavaScript', aliases: ['javascript', 'es6', 'ecmascript', 'js'] },
  { canonical: 'React', aliases: ['react', 'reactjs', 'react.js', 'hooks'] },
  { canonical: 'Node.js', aliases: ['node', 'nodejs', 'node.js'] },
  { canonical: 'Express.js', aliases: ['express', 'expressjs', 'express.js'] },
  { canonical: 'REST APIs', aliases: ['rest', 'rest api', 'restful', 'rest apis'] },
  { canonical: 'MongoDB', aliases: ['mongodb', 'mongoose', 'nosql'] },
  { canonical: 'JWT Authentication', aliases: ['jwt', 'oauth', 'bcrypt', 'authentication', 'authorization'] },
  { canonical: 'Git & GitHub', aliases: ['git', 'github', 'version control'] },
  { canonical: 'Deployment', aliases: ['vercel', 'render', 'netlify', 'docker', 'deployment', 'ci/cd'] },
  { canonical: 'SQL', aliases: ['sql', 'postgresql', 'mysql'] },
  { canonical: 'Testing', aliases: ['jest', 'vitest', 'supertest', 'mocha', 'unit testing'] },
];

export async function extractTextFromResumeBuffer(file) {
  if (!file || !file.buffer) {
    const err = new Error('No resume file uploaded.');
    err.statusCode = 400;
    throw err;
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  let rawText = '';
  let extractionMethod = '';

  if (ext === '.pdf') {
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    try {
      const parsed = await parser.getText();
      rawText = parsed?.text || '';
      extractionMethod = 'pdf-parse';
    } finally {
      await parser.destroy();
    }
  } else if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    rawText = result?.value || '';
    extractionMethod = 'mammoth-docx';
  } else {
    const err = new Error('Unsupported file format. Please upload a PDF or DOCX file.');
    err.statusCode = 400;
    throw err;
  }

  const sanitized = sanitizePlainText(rawText, 25000);
  if (!sanitized || sanitized.length < 20) {
    const err = new Error(
      'Could not extract readable text from the uploaded document. If it is a scanned image PDF, please use manual profile entry.'
    );
    err.statusCode = 422;
    throw err;
  }

  return {
    text: sanitized,
    extractionMethod,
    fileName: sanitizePlainText(file.originalname || 'resume', 160),
    fileType: ext.replace('.', ''),
    fileSize: file.size || file.buffer.length,
  };
}

/**
 * Deterministic baseline extraction from resume text (no AI required).
 * Extracted skills are strictly treated as CLAIMED skills until verified.
 */
export function extractStructuredFieldsDeterministic(rawText) {
  const text = sanitizePlainText(rawText, 25000);
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const fullName =
    lines[0] && lines[0].length <= 60 && !lines[0].includes('@') && !/^https?:/i.test(lines[0])
      ? lines[0]
      : '';

  const lower = text.toLowerCase();
  const claimedSkills = [];
  for (const item of KNOWN_SKILL_KEYWORDS) {
    const matched = item.aliases.some((alias) => {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower);
    });
    if (matched) {
      claimedSkills.push({
        name: item.canonical,
        level: 'beginner',
        source: 'resume',
      });
    }
  }

  const sectionLines = (headerPattern) => {
    const idx = lines.findIndex((l) => headerPattern.test(l));
    if (idx === -1) return [];
    const collected = [];
    for (let i = idx + 1; i < Math.min(idx + 8, lines.length); i += 1) {
      if (/^(education|experience|projects|skills|certifications|achievements|summary)\b/i.test(lines[i])) {
        break;
      }
      collected.push(lines[i]);
    }
    return collected;
  };

  const eduLines = sectionLines(/^education\b/i);
  const expLines = sectionLines(/^(work\s+)?experience\b/i);
  const projLines = sectionLines(/^projects?\b/i);
  const certLines = sectionLines(/^certifications?\b/i);
  const achLines = sectionLines(/^achievements?\b/i);

  return {
    fullName,
    education: eduLines.slice(0, 3).map((line) => ({
      institution: line.slice(0, 120),
      degree: '',
      field: '',
      year: '',
    })),
    experience: expLines.slice(0, 4).map((line) => ({
      company: '',
      title: line.slice(0, 120),
      duration: '',
      summary: line,
    })),
    projects: projLines.slice(0, 4).map((line) => ({
      title: line.slice(0, 100),
      description: line,
      technologies: [],
    })),
    certifications: certLines.slice(0, 5),
    achievements: achLines.slice(0, 5),
    claimedSkills,
  };
}
