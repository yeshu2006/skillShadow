import axios from 'axios';
import { env } from '../config/env.js';

export async function getPublicGithubRepos(req, res) {
  const username = String(req.params.username || '').trim();
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(username)) {
    return res.status(400).json({ error: 'Invalid GitHub username format.' });
  }

  try {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'SkillShadow-App',
    };
    if (env.githubToken) {
      headers.Authorization = `Bearer ${env.githubToken}`;
    }

    const response = await axios.get(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
      { headers, timeout: 8000 }
    );

    const repos = (response.data || []).map((r) => ({
      name: r.name,
      description: r.description || '',
      language: r.language || 'Unknown',
      stars: r.stargazers_count || 0,
      url: r.html_url,
      updatedAt: r.updated_at,
    }));

    res.json({ username, repos });
  } catch (err) {
    const status = err?.response?.status || 502;
    res.status(status === 404 ? 404 : 502).json({
      error:
        status === 404
          ? `GitHub user "${username}" not found.`
          : 'Could not reach GitHub API right now. You can add projects manually instead.',
    });
  }
}
