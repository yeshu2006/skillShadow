import React, { useEffect, useState } from 'react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { RECRUITER_ORG_TABS } from '../../utils/navTabs';
import { api } from '../../services/api';

export default function RecruiterSettingsPage() {
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/ai/usage');
        setUsage(data);
      } catch {
        // Ignore
      }
    })();
  }, []);

  return (
    <AppShell
      title="Recruiter Settings & Governance"
      subtitle="AI usage quotas and ethical hiring guardrails"
    >
      <SubNavTabs tabs={RECRUITER_ORG_TABS} />
      <div className="card" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card-title">Hiring Integrity Policy</div>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
          SkillShadow provides AI-assisted evidence summaries and interview questions only. Automated rejection or automated final hiring decisions are disabled by design, and protected demographic attributes are never used for ranking or selection.
        </p>
        {usage && (
          <div className="card-subtle" style={{ fontSize: 13 }}>
            <strong>Daily AI Assistant Quota:</strong> {usage.usedToday}/{usage.dailyLimit} requests used today • Primary provider: {usage.primaryProvider}
          </div>
        )}
      </div>
    </AppShell>
  );
}
