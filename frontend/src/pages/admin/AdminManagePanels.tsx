import { useState } from "react";
import { Coins, Plus, ShieldCheck, Trash2, UserCog } from "lucide-react";

import {
  TRACK_TRACKS,
  can,
  readAuditLog,
  roleLabel,
  scopeTracks,
  useAdminAuth,
} from "../../state/adminAuth";
import type { AdminRole } from "../../state/adminAuth";
import { readRewardConfig, writeRewardConfig } from "../../data/rewards";
import type { RewardConfig } from "../../data/rewards";
import { trackMeta } from "../../data/tracks";
import type { TrackId } from "../../types/landing";

/**
 * Reward configuration. Track administrators can change the coin amounts for
 * their own track only; the super administrator can switch tracks and change
 * every rule. Learners never determine a payout.
 */
export function RewardsPanel({ role }: { role: AdminRole }) {
  const allowed = scopeTracks(role);
  const [track, setTrack] = useState<TrackId>(allowed[0]);
  const [config, setConfig] = useState<RewardConfig>(() => readRewardConfig());
  const [saved, setSaved] = useState<string | null>(null);

  const rules = config[track] ?? [];

  const commit = (next: RewardConfig) => {
    setConfig(next);
    writeRewardConfig(next);
    setSaved(`Saved for ${trackMeta[track].name}.`);
    window.setTimeout(() => setSaved(null), 2600);
  };

  return (
    <section className="admin__panel">
      <div className="admin__panel-head">
        <h2>
          <Coins size={17} aria-hidden="true" /> Coin reward rules
        </h2>
        {allowed.length > 1 ? (
          <select value={track} onChange={(event) => setTrack(event.target.value as TrackId)}>
            {allowed.map((id) => (
              <option key={id} value={id}>
                {trackMeta[id].name}
              </option>
            ))}
          </select>
        ) : (
          <span className="admin__muted">{trackMeta[track].name}</span>
        )}
      </div>

      <p className="admin__muted">
        Coins are paid from this configuration the moment an activity is verified. Disabled rules
        pay nothing; the ledger keeps existing payments intact. XP and coins are separate systems.
      </p>

      <div className="admin__table-wrap">
        <table className="admin__table">
          <thead>
            <tr>
              <th>Activity</th>
              <th>Rule</th>
              <th>Coins</th>
              <th>Enabled</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.activity}>
                <td>
                  <strong>{rule.label}</strong>
                  <em>{rule.hint}</em>
                </td>
                <td>{rule.repeatable ? "Repeatable per item" : "Once per learner"}</td>
                <td>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    value={rule.coins}
                    style={{ width: 90 }}
                    onChange={(event) => {
                      const coins = Math.max(0, Number(event.target.value) || 0);
                      commit({
                        ...config,
                        [track]: rules.map((item) =>
                          item.activity === rule.activity ? { ...item, coins } : item,
                        ),
                      });
                    }}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    aria-label={`${rule.label} enabled`}
                    onChange={(event) => {
                      const enabled = event.target.checked;
                      commit({
                        ...config,
                        [track]: rules.map((item) =>
                          item.activity === rule.activity ? { ...item, enabled } : item,
                        ),
                      });
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {saved && (
        <p className="admin-notice" role="status">
          <ShieldCheck size={14} /> {saved}
        </p>
      )}
      <p className="admin__caveat">
        Reward changes apply to activities recorded from now on. Already-paid keys are never
        re-priced, so a learner cannot gain coins by refreshing.
      </p>
    </section>
  );
}

/** Super-administrator provisioning and the audit trail. */
export function AdminsPanel() {
  const { session, accounts, createAdmin, removeAdmin, auditLog, refreshAccounts } = useAdminAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "frontend" as AdminRole,
  });
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!session || !can(session.role, "admins")) {
    return (
      <section className="admin__panel">
        <h2>Administrator accounts</h2>
        <p className="admin__muted">
          Only the super administrator can view or change administrator accounts.
        </p>
      </section>
    );
  }

  const submit = async () => {
    setBusy(true);
    const result = await createAdmin(form);
    setBusy(false);
    if (!result.ok) {
      setMessage(result.error ?? "Could not create the account.");
      return;
    }
    setMessage(`${form.email} can now sign in as ${roleLabel[form.role]}.`);
    setForm({ name: "", email: "", password: "", role: "frontend" });
    await refreshAccounts();
  };

  return (
    <>
      <section className="admin__panel">
        <div className="admin__panel-head">
          <h2>
            <UserCog size={17} aria-hidden="true" /> Administrator accounts
          </h2>
          <span className="admin__muted">{accounts.length} identities</span>
        </div>

        <div className="admin__table-wrap">
          <table className="admin__table">
            <thead>
              <tr>
                <th>Administrator</th>
                <th>Role</th>
                <th>Created</th>
                <th>Created by</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <tr key={account.id}>
                  <td>
                    <strong>{account.name}</strong>
                    <em>{account.email}</em>
                  </td>
                  <td>{roleLabel[account.role]}</td>
                  <td>{new Date(account.createdAt).toLocaleDateString("en-GB")}</td>
                  <td>{account.createdBy === "seed" ? "Seeded" : account.createdBy ?? "—"}</td>
                  <td>
                    {account.id === session.accountId ? (
                      <span className="admin__muted">You</span>
                    ) : (
                      <button
                        type="button"
                        className="is-danger"
                        onClick={async () => {
                          if (!window.confirm(`Remove ${account.email}?`)) return;
                          const result = await removeAdmin(account.id);
                          setMessage(result.ok ? `${account.email} removed.` : result.error ?? "");
                        }}
                      >
                        <Trash2 size={12} /> Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin__panel-head" style={{ marginTop: 18 }}>
          <h2>
            <Plus size={16} aria-hidden="true" /> Provision an administrator
          </h2>
        </div>
        <div className="admin__form">
          <label className="admin-field">
            <span>Name</span>
            <input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Halima Bello"
            />
          </label>
          <label className="admin-field">
            <span>Email</span>
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="halima@dilp.local"
            />
          </label>
          <label className="admin-field">
            <span>Temporary password</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder="At least 10 characters"
            />
          </label>
          <label className="admin-field">
            <span>Scope</span>
            <select
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as AdminRole })}
            >
              <option value="super">Super administrator</option>
              {TRACK_TRACKS.map((id) => (
                <option key={id} value={id}>
                  {trackMeta[id].name}
                </option>
              ))}
            </select>
          </label>
          <div className="admin__actions admin__span-2">
            <button type="button" className="ls-btn ls-btn--gold" onClick={submit} disabled={busy}>
              <Plus size={14} /> {busy ? "Creating…" : "Create administrator"}
            </button>
          </div>
          {message && (
            <p className="admin-notice admin__span-2" role="status">
              <ShieldCheck size={14} /> {message}
            </p>
          )}
        </div>
        <p className="admin__caveat">
          Passwords are hashed before they are stored; the super administrator can create and remove
          other administrators but cannot remove the account they are signed in with, and at least
          one super administrator always remains.
        </p>
      </section>

      <section className="admin__panel">
        <h2>Audit log</h2>
        {auditLog.length === 0 ? (
          <p className="admin__muted">No administrator actions recorded yet.</p>
        ) : (
          <ul className="admin__activity">
            {[...auditLog].reverse().slice(0, 25).map((entry) => (
              <li key={entry.id}>
                <span className="admin__sub-icon" aria-hidden="true">
                  <ShieldCheck size={15} />
                </span>
                <span>
                  <strong>{entry.action}</strong>
                  <em>
                    {entry.actor} · {entry.detail}
                  </em>
                </span>
                <span className="admin__when">
                  {new Date(entry.at).toLocaleString("en-GB", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="admin__caveat">
          {readAuditLog().length} recorded administrator actions in this browser.
        </p>
      </section>
    </>
  );
}
