import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import AppShell from '../../components/AppShell';
import SubNavTabs from '../../components/SubNavTabs';
import { RECRUITER_ORG_TABS } from '../../utils/navTabs';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../services/api';

export default function CompanyProfilePage() {
  const { setProfile, notify } = useAuth();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/recruiters/profile');
        setForm(data.profile);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    })();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/recruiters/profile', form);
      setForm(data.profile);
      setProfile(data.profile);
      notify('Company profile updated', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <AppShell title="Company Profile"><div className="card">Loading company profile...</div></AppShell>;
  }

  return (
    <AppShell title="Company & Recruiter Profile" subtitle="Manage your organization details shown on published jobs">
      <SubNavTabs tabs={RECRUITER_ORG_TABS} />
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSave} className="card" style={{ maxWidth: 740, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Recruiter Name</label>
            <input className="input" value={form.recruiterName || ''} onChange={(e) => setForm({ ...form, recruiterName: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Professional Email</label>
            <input className="input" type="email" value={form.professionalEmail || ''} onChange={(e) => setForm({ ...form, professionalEmail: e.target.value })} required />
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Company Name</label>
            <input className="input" value={form.companyName || ''} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Role Title</label>
            <input className="input" value={form.roleTitle || ''} onChange={(e) => setForm({ ...form, roleTitle: e.target.value })} />
          </div>
        </div>
        <div className="grid-3">
          <div className="form-group">
            <label className="form-label">Company Website</label>
            <input className="input" value={form.companyWebsite || ''} onChange={(e) => setForm({ ...form, companyWebsite: e.target.value })} placeholder="https://company.com" />
          </div>
          <div className="form-group">
            <label className="form-label">Company Size</label>
            <select className="select" value={form.companySize || '11-50'} onChange={(e) => setForm({ ...form, companySize: e.target.value })}>
              {['1-10', '11-50', '51-200', '201-1000', '1000+'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <input className="input" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Company Description</label>
          <textarea className="textarea" value={form.companyDescription || ''} onChange={(e) => setForm({ ...form, companyDescription: e.target.value })} />
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Company Profile'}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
