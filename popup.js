function checkIfOnKekaPage() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    const url = tab.url || "";

    const isKeka =
      url.includes("communicationcrafts.keka.com") &&
      (url.includes("/attendance") ||
        url.includes("/timesheet") ||
        url.includes("/mytime"));

    if (!isKeka) {
      document.getElementById("warning").style.display = "block";
      document.getElementById("mainContent").style.display = "none";
      return;
    }

    // If on Keka page → show main content and try load
    document.getElementById("warning").style.display = "none";
    document.getElementById("mainContent").style.display = "block";

    updateUI();
    tryLoadFromKeka();
  });
}

checkIfOnKekaPage();
const WEEKLY_TARGET_MINUTES = 42 * 60;
const FULL_DAY_MINUTES = 8 * 60 + 30;
const HALF_DAY_MINUTES = 4 * 60 + 30;
const PARTIAL_WORKED_MIN = 6 * 60 + 30;

let weekData = [
  { day: "Mon", time: "", leave: "none" },
  { day: "Tue", time: "", leave: "none" },
  { day: "Wed", time: "", leave: "none" },
  { day: "Thu", time: "", leave: "none" },
  { day: "Fri", time: "", leave: "none" },
];

function mm(t) {
  if (!t || !t.includes(":")) return 0;
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
function fmt(n) {
  if (n <= 0) return "00:00";
  const h = Math.floor(n / 60),
    m = n % 60;
  return `${h}:${m.toString().padStart(2, "0")}`;
}

function updateUI() {
  const full = weekData.filter((d) => d.leave === "full").length;
  const half = weekData.filter((d) => d.leave === "half").length;
  const part = weekData.filter((d) => d.leave === "partial").length;

  const deducted =
    full * FULL_DAY_MINUTES +
    half * HALF_DAY_MINUTES +
    part * (FULL_DAY_MINUTES - PARTIAL_WORKED_MIN);
  const required = WEEKLY_TARGET_MINUTES - deducted;
  const worked = weekData.reduce((s, d) => {
    if (d.leave === "full") return s;
    if (d.leave === "half") return s + HALF_DAY_MINUTES;
    if (d.leave === "partial") return s + PARTIAL_WORKED_MIN;
    return s + mm(d.time);
  }, 0);

  const remain = Math.max(0, required - worked);

  // Summary
  document.getElementById("summary").innerHTML = `
    <div class="sum-row"><span class="label">Target</span><span style="color: red;">${fmt(required)}</span></div>
    <div class="sum-row"><span class="label">Worked</span><span>${fmt(worked)} / ${fmt(required)}</span></div>
    <div class="sum-row"><span class="label">Remaining</span><span>${remain > 0 ? fmt(remain) : "—"}</span></div>
    <div class="sum-row"><span class="label">Status</span><span class="${remain > 0 ? "pending" : "good"}">${remain > 0 ? "Pending ⚠" : "Completed ✓"}</span></div>
  `;

  // Table
  const tbody = document.getElementById("tableBody");
  tbody.innerHTML = "";
  weekData.forEach((item, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.day}</td>
      <td><input type="text" class="time-input" id="t${i}" value="${item.time}" ${item.leave !== "none" ? "disabled" : ""}></td>
      <td><select id="l${i}"><option value="none" ${item.leave === "none" ? "selected" : ""}>None</option>
        <option value="partial" ${item.leave === "partial" ? "selected" : ""}>Partial</option>
        <option value="half" ${item.leave === "half" ? "selected" : ""}>Half</option>
        <option value="full" ${item.leave === "full" ? "selected" : ""}>Full</option></select></td>
    `;
    tbody.appendChild(tr);
  });

  // Listeners
  weekData.forEach((_, i) => {
    const ti = document.getElementById(`t${i}`);
    const li = document.getElementById(`l${i}`);
    if (ti)
      ti.addEventListener("input", (e) => {
        weekData[i].time = e.target.value;
        updateUI();
      });
    if (li)
      li.addEventListener("change", (e) => {
        weekData[i].leave = e.target.value;
        if (e.target.value === "full") weekData[i].time = "08:30";
        else if (e.target.value === "half") weekData[i].time = "04:30";
        else if (e.target.value === "partial") weekData[i].time = "06:30";
        else weekData[i].time = "";
        updateUI();
      });
  });
}

document.getElementById("resetBtn").onclick = () => {
  weekData = weekData.map((d) => ({ ...d, time: "", leave: "none" }));
  updateUI();
};

document.getElementById("refreshBtn").onclick = tryLoadFromKeka;

function tryLoadFromKeka() {
  const msg = document.getElementById("msg");
  msg.textContent = "Loading from Keka...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs[0].url || "";
    if (!url.includes("communicationcrafts.keka.com")) {
      msg.textContent = "Not on Keka page";
      return;
    }

    chrome.tabs.sendMessage(
      tabs[0].id,
      { action: "getKekaWeekData" },
      (res) => {
        if (res && res.success && res.weekData && res.weekData.length > 0) {
          weekData = res.weekData;
          msg.textContent = "Loaded from Keka!";
          updateUI();
        } else {
          msg.textContent =
            res?.message || "Open weekly attendance view & click Refresh";
        }
      },
    );
  });
}

// Right-click disable + optional message
document.addEventListener(
  "contextmenu",
  function (e) {
    e.preventDefault();
    e.stopPropagation();
    return false;
  },
  true,
);

document.addEventListener(
  "pointerdown",
  function (e) {
    if (e.button === 2) {
      // right mouse button
      e.preventDefault();
      e.stopPropagation();
      return false;
    }
  },
  true,
);

// Optional: show a small toast when someone tries right-click
// document.addEventListener('contextmenu', function(e) {
//   const toast = document.createElement('div');
//   // toast.textContent = "Right-click is disabled in this popup";
//   toast.style.cssText = `
//     position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
//     background: #333; color: white; padding: 12px 24px; border-radius: 8px;
//     z-index: 999999; font-size: 14px; box-shadow: 0 4px 12px rgba(0,0,0,0.4);
//     pointer-events: none;
//   `;
//   document.body.appendChild(toast);
//   setTimeout(() => toast.remove(), 2500);
// }, true);

// Start
updateUI();
tryLoadFromKeka(); // auto try when popup opens
