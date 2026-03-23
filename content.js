chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action !== "getKekaWeekData") return;

  //   console.log("[Keka Tracker] Fetching current week (Monday → Today)");

  const today = new Date();
  const dayOfWeek = today.getDay();

  let monday = new Date(today);
  const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  monday.setDate(today.getDate() - daysToSubtract);
  monday.setHours(0, 0, 0, 0);

  let endDate = new Date(today);
  endDate.setHours(23, 59, 59, 999);

  const fromDate = monday.toISOString().split("T")[0];
  const toDate = endDate.toISOString().split("T")[0];

  const API_BASE =
    "https://communicationcrafts.keka.com/k/attendance/api/mytime/attendance/summary";

  const urlWithRange = `${API_BASE}?from=${fromDate}&to=${toDate}`;

  const token =
    localStorage.getItem("access_token") ||
    sessionStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("keka_auth") ||
    localStorage.getItem("auth_token") ||
    localStorage.getItem("id_token");

  // console.log(">>>>>>>>>>>>>>>>>.",token)

  if (!token) {
    sendResponse({
      success: false,
      message: "No login token found. Are you logged in?",
    });
    return true;
  }

  fetch(urlWithRange, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      if (!data.succeeded || !Array.isArray(data.data)) {
        throw new Error("Invalid response format");
      }

      const dayOrder = ["Mon", "Tue", "Wed", "Thu", "Fri"];
      const weekMap = {};

      // Fill ALL days Monday → Today as empty first
      const tempDate = new Date(monday);

      while (tempDate <= today) {
        const dayName = tempDate.toLocaleString("en-US", {
          weekday: "short",
        });

        if (dayOrder.includes(dayName)) {
          weekMap[dayName] = {
            day: dayName,
            time: "00:00",
            leave: "none",
          };
        }

        tempDate.setDate(tempDate.getDate() + 1);
      }

      // 2️⃣ Overwrite with actual API data IF valid
      data.data.forEach((entry) => {
        if (!entry.attendanceDate) return;

        const date = new Date(entry.attendanceDate);
        const dayName = date.toLocaleString("en-US", {
          weekday: "short",
        });

        if (!weekMap[dayName]) return;

        let time = "00:00";
        let leave = "none";

        if (entry.effectiveHoursInHHMM) {
          const formatted = entry.effectiveHoursInHHMM
            .replace(/h\s*/g, ":")
            .replace(/m\s*/g, "")
            .replace(/\s+/g, "")
            .trim();

          // If not fulfilled (example: 00:00 or very small hours)
          if (formatted !== "00:00" && formatted !== "0:0") {
            time = formatted;
          }
        }

        if (entry.leaveDayDuration > 0 || entry.leaveDayStatuses?.length > 0) {
          leave = entry.leaveDayDuration >= 8 ? "full" : "partial";
        } else if (entry.attendanceDayStatus !== 1) {
          leave = "full";
        }

        weekMap[dayName] = {
          day: dayName,
          time,
          leave,
        };
      });

      // 3️⃣ Convert to ordered array
      const weekData = dayOrder
        .filter((day) => weekMap[day])
        .map((day) => weekMap[day]);

      sendResponse({ success: true, weekData });
    })
    .catch((err) => {
      sendResponse({
        success: false,
        message: "Failed to fetch current week: " + err.message,
      });
    });

  return true;
});
