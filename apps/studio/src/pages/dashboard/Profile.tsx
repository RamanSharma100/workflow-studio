import { useState } from 'react';
import useAuth from '@/hooks/useAuth';
import useToast from '@/hooks/useToast';
import { Card, Button, Input } from '@/shared';
import {
  FaUser,
  FaEnvelope,
  FaShieldAlt,
  FaKey,
  FaLock,
  FaSync,
  FaSignOutAlt,
  FaBuilding,
  FaIdBadge,
} from 'react-icons/fa';
import { supabase } from '@/helpers/supabase';

const ProfilePage = () => {
  const { user, signOut } = useAuth();
  const toast = useToast();

  const [displayName, setDisplayName] = useState<string>(
    user?.user_metadata?.full_name || user?.user_metadata?.display_name || '',
  );
  const [organization, setOrganization] = useState<string>(
    user?.user_metadata?.organization || '',
  );
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdatingProfile(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          full_name: displayName,
          display_name: displayName,
          organization: organization,
        },
      });
      if (error) throw error;
      toast.success('Profile details updated successfully!');
    } catch (err: any) {
      toast.error(`Failed to update profile: ${err.message || 'Unknown error'}`);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;
      toast.success('Password updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      toast.error(`Failed to change password: ${err.message || 'Unknown error'}`);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const userEmail = user?.email || 'user@example.com';
  const createdDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active Account';

  return (
    <div className="min-h-screen bg-bg text-text p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Profile Card */}
        <Card className="p-6 border border-border bg-surface shadow-xl rounded-2xl">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {/* Avatar Circle */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-500 p-1 shadow-xl flex-shrink-0">
              <div className="w-full h-full rounded-full bg-surface flex items-center justify-center text-violet-400 font-bold text-2xl uppercase">
                {displayName ? displayName.charAt(0) : userEmail.charAt(0)}
              </div>
            </div>

            {/* Profile Summary */}
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-bold text-text truncate">
                  {displayName || 'User Profile'}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 text-violet-400 border border-violet-500/30">
                  Member
                </span>
              </div>
              <p className="text-sm text-text-muted flex items-center justify-center sm:justify-start gap-1.5">
                <FaEnvelope className="w-3.5 h-3.5 text-text-subtle" />
                <span>{userEmail}</span>
              </p>
              <p className="text-xs text-text-subtle pt-1">
                Account created on <span className="font-semibold text-text-muted">{createdDate}</span>
              </p>
            </div>

            {/* Sign Out Button */}
            <button
              onClick={signOut}
              className="px-3.5 py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-all text-xs font-semibold flex items-center gap-1.5 flex-shrink-0">
              <FaSignOutAlt className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </Card>

        {/* Main Grid: Details & Password */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personal Information Form */}
          <Card className="p-6 border border-border bg-surface shadow-md rounded-2xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <FaIdBadge className="text-violet-500 w-4 h-4" />
              <h2 className="text-base font-bold text-text">Personal Details</h2>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <Input
                label="Display Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Enter your name"
              />

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  Email Address
                </label>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-bg border border-border text-sm text-text-muted">
                  <FaEnvelope className="text-text-subtle w-3.5 h-3.5" />
                  <span className="truncate">{userEmail}</span>
                  <span className="ml-auto text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                    Verified
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  Organization / Team
                </label>
                <div className="relative">
                  <FaBuilding className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle w-3.5 h-3.5" />
                  <input
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder="Company or Team name (optional)"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-bg border border-border text-sm text-text placeholder-text-subtle focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                disabled={isUpdatingProfile}
                className="w-full flex items-center justify-center gap-2 !py-2.5 !rounded-xl !text-xs !font-bold">
                {isUpdatingProfile ? (
                  <>
                    <FaSync className="animate-spin w-3 h-3" />
                    <span>Saving Changes...</span>
                  </>
                ) : (
                  <>
                    <FaUser className="w-3 h-3" />
                    <span>Save Profile Changes</span>
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Change Password Card */}
          <Card className="p-6 border border-border bg-surface shadow-md rounded-2xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <FaLock className="text-violet-500 w-4 h-4" />
              <h2 className="text-base font-bold text-text">Security & Password</h2>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  New Password
                </label>
                <div className="relative">
                  <FaKey className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle w-3.5 h-3.5" />
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-bg border border-border text-sm text-text placeholder-text-subtle focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-text-muted uppercase tracking-wider block">
                  Confirm New Password
                </label>
                <div className="relative">
                  <FaKey className="absolute left-3 top-1/2 -translate-y-1/2 text-text-subtle w-3.5 h-3.5" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-bg border border-border text-sm text-text placeholder-text-subtle focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={isChangingPassword}
                className="w-full flex items-center justify-center gap-2 !py-2.5 !rounded-xl !text-xs !font-bold border-violet-500/30 hover:border-violet-500">
                {isChangingPassword ? (
                  <>
                    <FaSync className="animate-spin w-3 h-3" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <>
                    <FaShieldAlt className="w-3 h-3 text-violet-500" />
                    <span>Update Password</span>
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
