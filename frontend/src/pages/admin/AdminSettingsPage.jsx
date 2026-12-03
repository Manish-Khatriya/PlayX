import { useState, useEffect } from 'react';
import { ShieldCheck, Save, Lock } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ fullName: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [passForm, setPassForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({ fullName: user.fullName || '', phone: user.phone || '' });
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/auth/profile', form);
      await refreshProfile();
      showToast('Admin profile updated successfully', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setSavingPass(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: passForm.currentPassword,
        newPassword: passForm.newPassword,
      });
      showToast(res.data?.message || 'Admin password updated!', 'success');
      setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Password update failed', 'error');
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">Store &amp; Admin Settings</h1>
        <p className="text-sm text-[#6A789A]">Manage administrator profile and PlayX store details</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-6">
          <h2 className="font-display text-base font-bold text-[#1F3A5F]">Administrator Profile</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#222831]">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="playx-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#222831]">
                Admin Email
              </label>
              <input
                disabled
                value={user?.email || ''}
                className="playx-input bg-[#F5F8FC] text-[#6A789A]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#222831]">
                Contact Phone
              </label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="playx-input"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A5F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5AA9E6] transition-colors"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          {/* Change Admin Password */}
          <div className="mt-8 border-t border-[#E5ECF6] pt-6">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#5AA9E6]" />
              <h3 className="font-display text-base font-bold text-[#1F3A5F]">Set New Password</h3>
            </div>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3.5">
              <input
                type="password"
                required
                placeholder="Current Password"
                value={passForm.currentPassword}
                onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
                className="playx-input"
              />
              <input
                type="password"
                required
                minLength={6}
                placeholder="New Password (min 6 chars)"
                value={passForm.newPassword}
                onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
                className="playx-input"
              />
              <input
                type="password"
                required
                placeholder="Confirm New Password"
                value={passForm.confirmPassword}
                onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
                className="playx-input"
              />
              <button
                type="submit"
                disabled={savingPass}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A5F] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#5AA9E6] transition-colors"
              >
                <Lock className="h-4 w-4" />
                {savingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#5AA9E6]" />
            <h2 className="font-display text-base font-bold text-[#1F3A5F]">
              Store Configuration Summary
            </h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            {[
              ['Store Name', 'PlayX Gaming Accessories'],
              ['Store Currency', 'INR (₹)'],
              ['Free Shipping Threshold', 'Orders above ₹999'],
              ['Payment Gateway', 'Razorpay Standard Checkout (Test Mode)'],
              ['Active Promo Codes', 'PLAYX10 (10% Off), GAMER500 (₹500 Off)'],
              ['Database Engine', 'MySQL 8 (playx_db)'],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between rounded-xl bg-[#F5F8FC] px-4 py-3"
              >
                <span className="font-medium text-[#6A789A]">{k}</span>
                <span className="font-bold text-[#1F3A5F]">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
