import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Bell,
  CalendarDays,
  FileText,
  Inbox,
  Megaphone,
  Menu,
  Radio,
  Settings,
  ShieldCheck,
} from "lucide-react";

import { Modal } from "../common/Modal";
import { Button } from "../common";
import { notifications } from "../../data/gamification";
import { useLearner } from "../../state/LearnerProvider";
import { useLeadership } from "../../state/LeadershipProvider";
import { CoinBalance } from "../gamification/CoinReward";

const notificationIcon = {
  assessment: ShieldCheck,
  project: FileText,
  achievement: Award,
  announcement: Megaphone,
  session: Radio,
  submission: Inbox,
  deadline: CalendarDays,
};

type NotificationKind = keyof typeof notificationIcon;

export function LearnerTopbar({ onMenu }: { onMenu: () => void }) {
  const {
    track,
    trackId,
    toast,
    currentWeek,
    unreadNotifications,
    markNotificationsRead,
  } = useLearner();
  const {
    notifications: platformNotifications,
    unreadCount: platformUnread,
    markRead,
    markAllRead,
  } = useLeadership();
  const [panel, setPanel] = useState<"none" | "bell">("none");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefs, setPrefs] = useState({ digest: true, deadlines: true, sound: false });

  const closePanels = () => setPanel("none");

  const notificationTarget = (kind: NotificationKind) => {
    if (kind === "assessment" || kind === "deadline") return `/assessments/${currentWeek}`;
    if (kind === "project" || kind === "submission") return `/projects/${trackId}-squad`;
    if (kind === "achievement") return "/achievements";
    if (kind === "session") return "/leadership";
    return "/dashboard";
  };

  const mergedNotifications = [
    ...platformNotifications.map((item) => ({
      id: item.id,
      kind: item.kind as NotificationKind,
      title: item.title,
      body: item.body,
      time: new Date(item.createdAt).toLocaleDateString("en-GB"),
      to: item.to,
    })),
    ...notifications.map((item) => ({
      id: item.id,
      kind: item.kind as NotificationKind,
      title: item.title,
      body: item.body,
      time: item.time,
      to: undefined as string | undefined,
    })),
  ];
  const totalUnread = unreadNotifications + platformUnread;

  return (
    <header className="topbar">
      <button type="button" className="topbar__menu" onClick={onMenu} aria-label="Open navigation">
        <Menu size={22} />
      </button>

      <div className="topbar__spacer" />

      <div className="topbar__actions">
        <CoinBalance />

        <Link className="icon-btn topbar__icon" to="/assessments" aria-label="Assessments calendar">
          <CalendarDays size={20} />
        </Link>

        <button
          type="button"
          className="icon-btn topbar__icon"
          aria-label="Preferences"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings size={20} />
        </button>

        <div className="topbar__pop-wrap">
          <button
            type="button"
            className="icon-btn topbar__icon topbar__bell"
            aria-label="Notifications"
            aria-expanded={panel === "bell"}
            onClick={() => setPanel(panel === "bell" ? "none" : "bell")}
          >
            <Bell size={20} />
            {totalUnread > 0 && (
              <span className="topbar__dot" aria-hidden="true">
                {totalUnread > 9 ? "9+" : totalUnread}
              </span>
            )}
          </button>

          {panel === "bell" && (
            <>
              <button type="button" className="pop-scrim" aria-label="Close notifications" onClick={closePanels} />
              <div className="pop pop--notifications">
                <div className="pop__head">
                  <strong>Notifications</strong>
                  <button
                    type="button"
                    className="pop__link"
                    onClick={() => {
                      markNotificationsRead();
                      markAllRead();
                      toast("All notifications marked as read", "info");
                    }}
                  >
                    Mark all read
                  </button>
                </div>
                <ul className="pop__list">
                  {mergedNotifications.map((notification) => {
                    const Icon = notificationIcon[notification.kind] ?? Megaphone;
                    return (
                      <li key={notification.id}>
                        <Link
                          className="pop__item"
                          to={notification.to ?? notificationTarget(notification.kind)}
                          onClick={() => {
                            markRead(notification.id);
                            closePanels();
                          }}
                        >
                          <span className={`pop__ic pop__ic--${notification.kind}`}>
                            <Icon size={17} />
                          </span>
                          <span className="pop__copy">
                            <strong>{notification.title}</strong>
                            <span>{notification.body}</span>
                            <em>{notification.time}</em>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        </div>

        <Link className="cohort-pill" to="/my-track" aria-label={`${track.name}. Track details and curriculum`}>
          <span className={`cohort-pill__dot tone-${track.tone}`} aria-hidden="true" />
          <span className="cohort-pill__label">
            {track.shortName}
            <em>Cohort 2</em>
          </span>
        </Link>
      </div>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} eyebrow="Preferences" title="How we nudge you">
        <div className="pref">
          {[
            { key: "digest" as const, label: "Weekly progress email", hint: "A Monday summary of lessons, XP and deadlines." },
            { key: "deadlines" as const, label: "Deadline reminders", hint: "24 hours before an assessment or project milestone." },
            { key: "sound" as const, label: "Celebration sound", hint: "A short chime when you clear a Boss Level." },
          ].map((row) => (
            <label className="pref__row" key={row.key}>
              <span>
                <strong>{row.label}</strong>
                <em>{row.hint}</em>
              </span>
              <input
                type="checkbox"
                checked={prefs[row.key]}
                onChange={(event) =>
                  setPrefs((current) => ({ ...current, [row.key]: event.target.checked }))
                }
              />
              <span className="pref__switch" aria-hidden="true" />
            </label>
          ))}
        </div>
        <Button
          variant="gold"
          block
          className="pref__save"
          onClick={() => {
            setSettingsOpen(false);
            toast("Preferences saved");
          }}
        >
          Save preferences
        </Button>
      </Modal>

    </header>
  );
}
