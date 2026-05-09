"use client";
import { useEffect, useState } from "react";
import useUser from "@/utils/useUser";
import { User, Building2, Shield, Bell, Save } from "lucide-react";

export default function SettingsPage() {
  const { data: user, loading, refetch } = useUser();
  const [activeTab, setActiveTab] = useState("profile");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "organization", label: "Organization", icon: Building2 },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
  ];

  // Initialize name when user data loads
  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user]);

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
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save profile:", err);
    } finally {
      setSaving(false);
    }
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
              {user?.email?.[0]}
            </div>
            <div>
              <div className="font-semibold text-slate-900 text-lg">
                {user?.name || user?.email}
              </div>
              <div className="text-sm text-slate-500">{user?.email}</div>
              <div className="mt-1 px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold inline-block capitalize">
                {user?.role?.replace(/_/g, " ")}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                value={name || user?.name || ""}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your full name"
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
              Your account is secured with argon2-hashed credentials.
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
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
                className="w-full border border-slate-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="••••••••"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={showSaved}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500"
            >
              <Save size={16} /> Update Password
            </button>
          </div>
        </div>
      )}

      {activeTab === "notifications" && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5">
          <h2 className="font-semibold text-slate-900">
            Notification Preferences
          </h2>
          {[
            {
              label: "New tender published",
              desc: "Get notified when a new tender is published in your category",
            },
            {
              label: "Offer status changes",
              desc: "Get notified when your offer status is updated",
            },
            {
              label: "Contract updates",
              desc: "Get notified when a contract is signed or updated",
            },
            {
              label: "Evaluation results",
              desc: "Get notified when evaluation results are finalized",
            },
            {
              label: "Submission deadline reminders",
              desc: "Receive reminders 24 hours before submission deadlines",
            },
          ].map((pref, idx) => (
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
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked={idx < 3}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-blue-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all" />
              </label>
            </div>
          ))}
          <div className="flex justify-end">
            <button
              onClick={showSaved}
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500"
            >
              <Save size={16} /> Save Preferences
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
