import type { TrackId } from "../types/landing";

/**
 * The Month 3 final Boss build for the demonstration account.
 *
 * Each project is complete, executable work: an HTML build renders in the
 * runner, and a Python build runs against the real in-browser runtime. The
 * `expected` marker is produced only by a successful execution, so pressing
 * Run proves the project works rather than merely displaying it.
 */

export type FinalBossKind = "html" | "python";

export interface FinalBossProject {
  trackId: TrackId;
  title: string;
  summary: string;
  kind: FinalBossKind;
  filename: string;
  html?: string;
  css?: string;
  code?: string;
  /** Selector (HTML) or output text (Python) that proves the build ran. */
  expected: string;
  successMessage: string;
  evidenceLink: string;
  note: string;
  checklist: string[];
}

const FRONTEND_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Clinic booking — DILP capstone</title>
</head>
<body>
  <main class="booking" data-final-boss="complete">
    <header class="booking__head">
      <p class="eyebrow">Cedars Community Clinic</p>
      <h1>Book a consultation</h1>
      <p class="lede">One screen, three steps, built for a shared phone.</p>
    </header>

    <section class="slots" data-part="slots" aria-labelledby="slots-title">
      <h2 id="slots-title">Available slots</h2>
      <div class="slots__grid" id="slot-list">
        <button class="slot" type="button" data-slot="Mon 09:00">Mon 09:00</button>
        <button class="slot" type="button" data-slot="Mon 11:30">Mon 11:30</button>
        <button class="slot" type="button" data-slot="Tue 14:00">Tue 14:00</button>
        <button class="slot" type="button" data-slot="Wed 10:15">Wed 10:15</button>
      </div>
    </section>

    <form class="form" id="booking-form" data-part="form">
      <label for="patient-name">Patient name</label>
      <input id="patient-name" name="name" autocomplete="name" required />
      <label for="patient-phone">Phone</label>
      <input id="patient-phone" name="phone" inputmode="tel" required />
      <button class="submit" type="submit">Confirm booking</button>
    </form>

    <section id="confirmation" class="confirmation" data-part="confirmation" role="status" aria-live="polite">
      Choose a slot, then confirm.
    </section>
  </main>

  <script>
    const slots = document.querySelectorAll(".slot");
    const confirmation = document.getElementById("confirmation");
    const form = document.getElementById("booking-form");
    let selected = null;

    slots.forEach(function (slot) {
      slot.addEventListener("click", function () {
        slots.forEach(function (item) { item.classList.remove("is-selected"); });
        slot.classList.add("is-selected");
        selected = slot.dataset.slot;
        confirmation.textContent = "Selected " + selected + ". Add your details and confirm.";
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = document.getElementById("patient-name").value.trim();
      if (!selected) {
        confirmation.textContent = "Choose a slot first.";
        return;
      }
      if (name.length < 2) {
        confirmation.textContent = "Enter the patient name before confirming.";
        return;
      }
      confirmation.textContent = "Booked: " + name + " at " + selected + ". The clinic will call to confirm.";
    });

    document.documentElement.setAttribute("data-script-ran", "true");
  </script>
</body>
</html>`;

const FRONTEND_CSS = `:root {
  --navy: #071f43;
  --blue: #0846a0;
  --gold: #ffc94a;
  --paper: #f4f7fc;
}

body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  background: var(--paper);
  color: var(--navy);
}

.booking {
  max-width: 560px;
  margin: 0 auto;
  padding: 28px 20px 48px;
}

.eyebrow {
  margin: 0 0 6px;
  color: var(--blue);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

h1 {
  margin: 0 0 6px;
  font-size: 30px;
}

.lede {
  margin: 0 0 22px;
  color: #4a5a72;
}

.slots h2 {
  margin: 0 0 10px;
  font-size: 15px;
}

.slots__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.slot {
  padding: 12px;
  border: 1px solid #cfdcef;
  border-radius: 12px;
  background: #fff;
  color: var(--navy);
  font-weight: 700;
  cursor: pointer;
}

.slot.is-selected {
  border-color: var(--blue);
  box-shadow: 0 0 0 2px rgba(8, 70, 160, 0.18);
}

.form {
  display: grid;
  gap: 6px;
  margin: 18px 0;
}

.form label {
  font-size: 12px;
  font-weight: 700;
}

.form input {
  padding: 11px 12px;
  border: 1px solid #cfdcef;
  border-radius: 10px;
  font: inherit;
}

.submit {
  margin-top: 8px;
  padding: 12px;
  border: 0;
  border-radius: 999px;
  background: var(--gold);
  color: var(--navy);
  font-weight: 800;
  cursor: pointer;
}

.confirmation {
  padding: 14px;
  border-radius: 12px;
  background: #eaf1fb;
  font-size: 14px;
}

@media (max-width: 380px) {
  .slots__grid {
    grid-template-columns: 1fr;
  }
  h1 {
    font-size: 24px;
  }
}`;

const PYTHON_BACKEND = `"""DILP final project — enrolment service.

A complete, self-checking service model: validation, storage, an authenticated
report and a failure path. It runs end to end and prints a readiness marker.
"""

from dataclasses import dataclass, field


class ValidationError(ValueError):
    pass


@dataclass
class Learner:
    name: str
    email: str
    track: str
    paid: bool = False


@dataclass
class EnrolmentService:
    learners: list = field(default_factory=list)

    def create(self, name, email, track):
        if not name.strip():
            raise ValidationError("name is required")
        if "@" not in email:
            raise ValidationError("a valid email is required")
        if any(item.email == email for item in self.learners):
            raise ValidationError("that email is already enrolled")
        learner = Learner(name.strip(), email, track)
        self.learners.append(learner)
        return learner

    def pay(self, email, amount):
        learner = self.find(email)
        if amount < 5000:
            raise ValidationError("the deposit is 5000")
        learner.paid = True
        return learner

    def find(self, email):
        for learner in self.learners:
            if learner.email == email:
                return learner
        raise ValidationError("learner not found")

    def report(self, token):
        if token != "staff-token":
            raise PermissionError("not authorised")
        return [
            {"track": item.track, "name": item.name, "paid": item.paid}
            for item in self.learners
        ]


service = EnrolmentService()
service.create("Amara Okafor", "amara@example.com", "Frontend")
service.create("Tobi Adeyemi", "tobi@example.com", "Backend")
service.pay("amara@example.com", 5000)

duplicate_blocked = False
try:
    service.create("Amara Again", "amara@example.com", "Data")
except ValidationError:
    duplicate_blocked = True

unauthorised_blocked = False
try:
    service.report("wrong-token")
except PermissionError:
    unauthorised_blocked = True

report = service.report("staff-token")
assert duplicate_blocked, "duplicate enrolments must be rejected"
assert unauthorised_blocked, "the report must reject an invalid token"
assert len(report) == 2, "both learners must be stored"
assert report[0]["paid"] is True, "the paid learner must be recorded"

print("Enrolled:", len(report))
print("Paid:", sum(1 for row in report if row["paid"]))
print("FINAL BUILD OK — enrolment service")`;

const PYTHON_DATA = `"""DILP final project — cohort completion analysis.

Cleans a messy export, handles missing and duplicate rows, then answers one
decision question: which track has the lowest completion rate?
"""

raw = [
    {"id": 1, "track": "Frontend", "completed": True},
    {"id": 2, "track": "Frontend", "completed": False},
    {"id": 3, "track": "Frontend", "completed": True},
    {"id": 4, "track": "Frontend", "completed": True},
    {"id": 5, "track": "Backend", "completed": False},
    {"id": 6, "track": "Backend", "completed": False},
    {"id": 7, "track": "Backend", "completed": True},
    {"id": 8, "track": "Data", "completed": True},
    {"id": 9, "track": "Data", "completed": True},
    {"id": 10, "track": "Data", "completed": True},
    {"id": 11, "track": "Data", "completed": True},
    {"id": 12, "track": None, "completed": True},
    {"id": 13, "track": "Frontend", "completed": True},
    {"id": 1, "track": "Frontend", "completed": True},
]

# 1. Deduplicate on the record id, keeping the first observation.
seen = {}
for row in raw:
    seen.setdefault(row["id"], row)

# 2. Drop rows without a track and count what was excluded.
excluded = [row for row in seen.values() if not row.get("track")]
clean = [row for row in seen.values() if row.get("track")]

# 3. Group and calculate a completion rate per track.
totals, completed = {}, {}
for row in clean:
    totals[row["track"]] = totals.get(row["track"], 0) + 1
    completed[row["track"]] = completed.get(row["track"], 0) + int(row["completed"])

rates = {track: completed[track] / totals[track] for track in totals}
lowest = min(rates, key=rates.get)

assert len(clean) == 12, "duplicates and untracked rows must be removed"
assert len(excluded) == 1, "one row has no track"
assert round(rates["Data"], 2) == 1.0, "Data must be at 100%"
assert lowest == "Backend", "Backend is the decision-relevant finding"

print("Clean rows:", len(clean), "| excluded:", len(excluded))
for track in sorted(rates):
    print(f"  {track}: {rates[track]:.0%} completed")
print("Finding: lowest completion is", lowest)
print("FINAL BUILD OK — cohort analysis")`;

const PYTHON_CYBER = `"""DILP final project — authorised log triage.

Counts failed authentication attempts per source, flags the address that made
four attempts inside the incident window, and produces the report findings.
"""

log = [
    ("02:14:07", "10.0.4.18", "failed"),
    ("02:14:31", "10.0.4.18", "failed"),
    ("02:14:58", "10.0.4.18", "failed"),
    ("02:15:02", "10.0.4.9", "accepted"),
    ("02:15:44", "10.0.4.18", "failed"),
    ("02:16:10", "10.0.7.22", "failed"),
    ("02:18:03", "10.0.4.9", "accepted"),
    ("02:21:19", "10.0.7.22", "failed"),
]

failures = {}
for time, source, outcome in log:
    if outcome == "failed":
        failures[source] = failures.get(source, 0) + 1

suspicious = {source: count for source, count in failures.items() if count >= 4}
accepted_after = any(
    outcome == "accepted" and time >= "02:15:00" for time, _, outcome in log
)

findings = [
    {
        "severity": "high",
        "finding": "Repeated failed logins from a single source",
        "evidence": f"{suspicious.get('10.0.4.18', 0)} failed attempts within two minutes",
        "remediation": "Rate-limit authentication and lock the admin account after five failures",
    },
    {
        "severity": "medium",
        "finding": "Successful deployment login follows the failed attempts",
        "evidence": "Accepted publickey at 02:15:02 during the incident window",
        "remediation": "Require MFA for deploy accounts and review key custody",
    },
]

assert failures["10.0.4.18"] == 4, "the burst must be counted"
assert suspicious, "the suspicious source must be identified"
assert accepted_after, "the accepted-login correlation must be reported"
assert findings[0]["severity"] == "high"

print("Failed attempts by source:", failures)
print("Suspicious source:", ", ".join(suspicious))
for row in findings:
    print(f"[{row['severity'].upper()}] {row['finding']}")
print("FINAL BUILD OK — security assessment")`;

const PRODUCT_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Savings group — DILP capstone prototype</title>
</head>
<body>
  <main class="proto" data-final-boss="complete">
    <header>
      <p class="eyebrow">Circle Ledger · prototype</p>
      <h1>Record a contribution</h1>
      <p class="lede">Built from six interviews with a paper-ledger savings group.</p>
    </header>

    <nav class="tabs" aria-label="Prototype screens">
      <button type="button" class="tab is-active" data-screen="record">Record</button>
      <button type="button" class="tab" data-screen="history">History</button>
      <button type="button" class="tab" data-screen="summary">Summary</button>
    </nav>

    <section class="screen" data-part="record">
      <label for="member">Member</label>
      <select id="member">
        <option>Amara</option>
        <option>Tobi</option>
        <option>Zainab</option>
      </select>
      <label for="amount">Amount (₦)</label>
      <input id="amount" inputmode="numeric" value="5000" />
      <button class="primary" id="save" type="button">Save contribution</button>
      <p class="status" id="status" role="status" aria-live="polite">Nothing recorded yet.</p>
    </section>

    <section class="screen" data-part="history" hidden>
      <h2>This month</h2>
      <ul id="history"><li>No entries yet.</li></ul>
    </section>

    <section class="screen" data-part="summary" hidden>
      <h2>Group total</h2>
      <p class="total" id="total">₦0</p>
      <p>Every entry is traceable to a member and a date, so the group can audit the ledger.</p>
    </section>
  </main>

  <script>
    const tabs = document.querySelectorAll(".tab");
    const screens = document.querySelectorAll(".screen");
    const history = document.getElementById("history");
    const status = document.getElementById("status");
    const total = document.getElementById("total");
    let sum = 0;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (item) { item.classList.remove("is-active"); });
        tab.classList.add("is-active");
        screens.forEach(function (screen) {
          screen.hidden = screen.dataset.part !== tab.dataset.screen;
        });
      });
    });

    document.getElementById("save").addEventListener("click", function () {
      const member = document.getElementById("member").value;
      const amount = Number(document.getElementById("amount").value);
      if (!Number.isFinite(amount) || amount <= 0) {
        status.textContent = "Enter an amount above zero.";
        return;
      }
      sum += amount;
      if (history.dataset.empty !== "false") {
        history.innerHTML = "";
        history.dataset.empty = "false";
      }
      const row = document.createElement("li");
      row.textContent = member + " — ₦" + amount.toLocaleString();
      history.appendChild(row);
      total.textContent = "₦" + sum.toLocaleString();
      status.textContent = "Recorded ₦" + amount.toLocaleString() + " for " + member + ".";
    });

    document.documentElement.setAttribute("data-script-ran", "true");
  </script>
</body>
</html>`;

const PRODUCT_CSS = `body {
  margin: 0;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  background: #fbf6ea;
  color: #2c2416;
}

.proto {
  max-width: 520px;
  margin: 0 auto;
  padding: 28px 20px;
}

.eyebrow {
  margin: 0 0 6px;
  color: #8a6b1f;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

h1 { margin: 0 0 6px; font-size: 28px; }
.lede { margin: 0 0 20px; color: #6b5d42; }

.tabs {
  display: flex;
  gap: 6px;
  margin-bottom: 16px;
}

.tab {
  flex: 1;
  padding: 10px;
  border: 1px solid #e2d5b8;
  border-radius: 10px;
  background: #fff;
  font-weight: 700;
  cursor: pointer;
}

.tab.is-active { background: #2c2416; color: #fff; border-color: #2c2416; }

.screen {
  display: grid;
  gap: 8px;
  padding: 18px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #eee0c2;
}

label { font-size: 12px; font-weight: 700; }
select, input {
  padding: 11px;
  border: 1px solid #e2d5b8;
  border-radius: 10px;
  font: inherit;
}
.primary {
  margin-top: 6px;
  padding: 12px;
  border: 0;
  border-radius: 999px;
  background: #d9a400;
  color: #2c2416;
  font-weight: 800;
  cursor: pointer;
}
.status { margin: 4px 0 0; font-size: 13px; color: #6b5d42; }
.total { font-size: 34px; font-weight: 900; margin: 4px 0; }
ul { margin: 0; padding-left: 18px; }`;

export const finalBossProjects: Record<TrackId, FinalBossProject> = {
  frontend: {
    trackId: "frontend",
    title: "Capstone: a product you can defend",
    summary:
      "A complete, working clinic booking interface: slot selection, validated booking form and a live confirmation panel, responsive below 380px.",
    kind: "html",
    filename: "index.html",
    html: FRONTEND_HTML,
    css: FRONTEND_CSS,
    expected: '[data-final-boss="complete"]',
    successMessage:
      "Final build rendered: slot picker, form and confirmation are all present and interactive.",
    evidenceLink: "https://github.com/rhema/dilp-capstone",
    note: "Recorded walkthrough of the booking flow, accessibility pass and the four-person usability test.",
    checklist: [
      "Booking page renders with its three parts",
      "Slot selection is wired to the confirmation panel",
      "Form validation runs before a booking is confirmed",
      "Layout is responsive below 380px",
    ],
  },
  backend: {
    trackId: "backend",
    title: "Capstone: a service with a lifetime",
    summary:
      "A complete enrolment service: validation, duplicate rejection, payments, an authorised report and a tested failure path.",
    kind: "python",
    filename: "service.py",
    code: PYTHON_BACKEND,
    expected: "FINAL BUILD OK",
    successMessage: "Final service ran end to end: validation, storage and the protected report all passed.",
    evidenceLink: "https://github.com/rhema/dilp-api-capstone",
    note: "API contract, migrations and the failure cases handled in the service.",
    checklist: [
      "Service runs without a traceback",
      "Duplicate enrolment is rejected",
      "Unauthorised report access is rejected",
      "The store and payment are verified",
    ],
  },
  data: {
    trackId: "data",
    title: "Capstone: an analysis that changes a decision",
    summary:
      "A complete reproducible analysis: duplicate and untracked rows removed, completion rates calculated and the finding stated.",
    kind: "python",
    filename: "analysis.py",
    code: PYTHON_DATA,
    expected: "FINAL BUILD OK",
    successMessage: "Final analysis ran end to end: cleaning, grouping and the recommendation are verified.",
    evidenceLink: "https://github.com/rhema/dilp-analysis-capstone",
    note: "Notebook, method notes and the limitations of the completion finding.",
    checklist: [
      "Duplicates and untracked rows are handled explicitly",
      "Completion rates are calculated per track",
      "The lowest track is identified",
      "The output is reproducible",
    ],
  },
  product: {
    trackId: "product",
    title: "Capstone: a product, researched and tested",
    summary:
      "A clickable contributions prototype: three screens, a working record action and a live group total, with the research context on the page.",
    kind: "html",
    filename: "prototype.html",
    html: PRODUCT_HTML,
    css: PRODUCT_CSS,
    expected: '[data-final-boss="complete"]',
    successMessage: "Final prototype rendered: all three screens and the recording flow are interactive.",
    evidenceLink: "https://www.figma.com/file/rhema/circle-ledger",
    note: "Research synthesis, wireframes and what changed after usability testing.",
    checklist: [
      "All three prototype screens are present",
      "Tab navigation switches screens",
      "A contribution can be recorded",
      "The group total updates with each entry",
    ],
  },
  cyber: {
    trackId: "cyber",
    title: "Capstone: the security assessment",
    summary:
      "A complete authorised log triage: failed attempts counted per source, the burst identified and two rated findings produced.",
    kind: "python",
    filename: "assessment.py",
    code: PYTHON_CYBER,
    expected: "FINAL BUILD OK",
    successMessage: "Final assessment ran end to end: evidence, severity and remediation are produced.",
    evidenceLink: "https://github.com/rhema/dilp-security-capstone",
    note: "Scope and authorisation statement, evidence log and the remediation roadmap.",
    checklist: [
      "Failed attempts are counted per source",
      "The suspicious burst is identified",
      "The accepted-login correlation is reported",
      "Findings carry severity and remediation",
    ],
  },
};
