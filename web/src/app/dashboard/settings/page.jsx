"use client";
import { useEffect, useState } from "react";
import useUser from "@/utils/useUser";
import { User, Building2, Shield, Bell, Save, Users, Trash2, AlertCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

const NOTIF_PREFS_KEY = "pn_notif_prefs";
const NOTIF_ITEMS = [
  { label: "New tender published", desc: "Get notified when a new tender is published in your category" },
  { label: "Offer status changes", desc: "Get notified when your offer status is updated" },
  { label: "Contract updates", desc: "Get notified when a contract is signed or updated" },
  { label: "Evaluation results", desc: "Get notified when evaluation results are finalized" },
  { label: "Submission deadline reminders", desc: "Receive reminders 24 hours before submission deadlines" },
];
const DEFAULT_PREFS = [true, true, true, false, false];

function loadPrefs() {
  try {
    const stored = typeof window !== "undefined" && localStorage.getItem(NOTIF_PREFS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return DEFAULT_PREFS;
}

export default function SettingsPage() {
  const { data: user, loading, refetch } = useUser();
  const [activeTab, setActiveTab] = useState("profile");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");

  // Security tab state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Notifications tab state
  const [notifPrefs, setNotifPrefs] = useState(DEFAULT_PREFS);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const queryClient = useQueryClient();
  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "organization", label: "Organization", icon: Building2 },
    ["admin", "procurement_officer"].includes(user?.role) && { id: "team", label: "Team", icon: Users },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
  ].filter(Boolean);

  const { data: members, isLoading: membersLoading } = useQuery({
    queryKey: ["members"],
    queryFn: async () => {
      const res = await fetch("/api/members");
      if (!res.ok) return [];
      return res.json();
    },
    enabled: activeTab === "team",
  });

  const removeMember = useMutation({
    mutationFn: async (memberId) => {
      const res = await fetch(`/api/members/${memberId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to remove member");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user]);

  useEffect(() => {
    setNotifPrefs(loadPrefs());
  }, []);

  const onSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/security/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (response.ok) {
        await refetch();
        showSaved();
      }
    } catch (err) {
      console.error("Failed to save profile:", err);
    } finally {
      setSaving(false);
    }
  };

  const onChangePassword = async () => {
    setPasswordError("");
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("All password fields are required");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    setChangingPassword(true);
    try {
      const response = await fetch("/api/security/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (response.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        showSaved();
      } else {
        setPasswordError(data.error || "Failed to change password");
      }
    } catch {
      setPasswordError("Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  const onSavePrefs = () => {
    setSavingPrefs(true);
    try {
      localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(notifPrefs));
      showSaved();
    } finally {
      setSavingPrefs(false);
    }
  };

  const showSaved = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading) return <div className="h-64 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">
          Manage your account and preferences
        </p>
      </div>

      <div className="flex gap-1 bg-slate-100 p-1 rounded-xl w-fit flex-wrap">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? "bg-white text-blue-600 shadow-sm" : "text-slate-600 hover:text-slate-800"}`}
          >
            <tab.icon size={16} /> {tab.label}
          </button>
        ))}
      </div>

      {saved && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-sm font-medium">
          Changes saved successfully.
        </div>
      )}

      {activeTab === "profile" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900">Profile Information</h2>
          <div className="flex items-center gap-5">
            <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-2xl font-bold border-2 border-blue-200 uppercase">
              {(user?.org_name || user?.email)?.[0]}
            </div>
            <div>
              <div className="font-semibold text-slate-900 text-lg">
                {user?.org_name || user?.name || user?.email}
              </div>
              {user?.org_name && (
                <div className="text-sm text-slate-500">{user.name || user.email}</div>
              )}
              {!user?.org_name && (
                <div className="text-sm text-slate-500">{user?.email}</div>
              )}
              <div className="mt-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold inline-block capitalize">
                {user?.role?.replace(/_/g, " ")}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            {user?.org_name && (
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Company
                </label>
                <input
                  readOnly
                  value={user.org_name}
                  className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm bg-slate-50 text-slate-500 font-medium cursor-not-allowed"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Company Trustee Name
              </label>
              <input
                value={name || user?.name || ""}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Trustee full name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                defaultValue={user?.email || ""}
                disabled
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border border-slate-100">
            <Shield size={18} className="text-blue-500" />
            <div className="text-sm text-slate-600">
              <span className="font-medium text-slate-800">Role:</span>{" "}
              {user?.role?.replace(/_/g, " ")} — your role defines which parts
              of the system you can access and what actions you can perform.
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={onSave}
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
            >
              <Save size={16} /> {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "organization" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900">Organization Details</h2>
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm">
            Organization data is managed via the onboarding process. Contact an
            admin to change your organization association.
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Organization ID
            </label>
            <input
              readOnly
              defaultValue={user?.org_id || "Not assigned"}
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm bg-slate-50 text-slate-500 font-mono cursor-not-allowed"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Building2 size={16} className="text-slate-400" />
            To update your organization details, please use the{" "}
            <a href="/onboarding" className="text-blue-600 underline">
              onboarding wizard
            </a>
            .
          </div>
        </div>
      )}

      {activeTab === "security" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900">Security Settings</h2>
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 text-blue-700 font-medium text-sm mb-2">
              <Shield size={16} /> Authentication: Email & Password
            </div>
            <p className="text-sm text-blue-600">
              Your account is secured with scrypt-hashed credentials.
            </p>
          </div>
          {passwordError && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle size={16} className="shrink-0" /> {passwordError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs text-slate-500">
            Password must be at least 10 characters and include uppercase, lowercase, a number, and a symbol.
          </div>
          <div className="flex justify-end">
            <button
              onClick={onChangePassword}
              disabled={changingPassword}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
            >
              <Save size={16} /> {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </div>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900">
            Notification Preferences
          </h2>
          {NOTIF_ITEMS.map((pref, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-4 py-3 border-b border-slate-100 last:border-b-0"
            >
              <div>
                <div className="text-sm font-medium text-slate-800">
                  {pref.label}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{pref.desc}</div>
              </div>
              <button
                role="switch"
                aria-checked={notifPrefs[idx]}
                onClick={() =>
                  setNotifPrefs((p) => {
                    const next = [...p];
                    next[idx] = !next[idx];
                    return next;
                  })
                }
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  notifPrefs[idx] ? "bg-blue-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform ${
                    notifPrefs[idx] ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ))}
          <div className="flex justify-end">
            <button
              onClick={onSavePrefs}
              disabled={savingPrefs}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
            >
              <Save size={16} /> {savingPrefs ? "Saving..." : "Save Preferences"}
            </button>
          </div>
        </div>
      )}
      {activeTab === "team" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-slate-900">Team Members</h2>
            <div className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full font-medium">
              {members?.length || 0} Total
            </div>
          </div>
          
          <p className="text-sm text-slate-500">
            Manage users who have access to your organization's data. 
            Removing a user will revoke their access immediately.
          </p>

          <div className="space-y-3">
            {membersLoading ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-slate-50 rounded-lg" />
                ))}
              </div>
            ) : members?.length === 0 ? (
              <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Users className="mx-auto text-slate-300 mb-2" size={32} />
                <p className="text-sm text-slate-500">No other members found.</p>
              </div>
            ) : (
              members?.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold border border-blue-200">
                      {member.image ? (
                        <img src={member.image} alt="" className="h-full w-full rounded-full" />
                      ) : (
                        member.email[0].toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        {member.name || "Unnamed User"}
                        {member.id === user.id && (
                          <span className="ml-2 text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded-full uppercase tracking-tighter">You</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{member.email}</div>
                      <div className="mt-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {member.role?.replace(/_/g, " ")}
                      </div>
                    </div>
                  </div>
                  
                  {member.id !== user.id && (
                    <button
                      onClick={() => {
                        if (confirm(`Are you sure you want to remove ${member.name || member.email} from the organization?`)) {
                          removeMember.mutate(member.id);
                        }
                      }}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Remove member"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-blue-50 border border-blue-100 rounded-lg flex items-start gap-3">
            <Shield size={18} className="text-blue-500 mt-0.5" />
            <div className="text-xs text-blue-700 leading-relaxed">
              <span className="font-bold">Security Note:</span> Removing a member will end all their active sessions. 
              They will still be able to sign in to ProcureNet, but will no longer have access to your organization.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
