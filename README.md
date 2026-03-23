# Keka Weekly Time Tracker

A simple Chrome extension that helps you track your weekly working hours against Keka's **42-hour policy** (common in many Indian companies).

Automatically reads your effective hours from the Keka attendance page and shows:

- Total worked hours
- Required hours after leave deductions
- Remaining hours needed
- Status (Completed ✓ or Pending ⚠)

Perfect for employees who need to maintain 42 hours per week (8.5 hours/day × 5 days, with leave adjustments).

## Features

- Auto-fetches effective hours from Keka attendance page
- Supports leave types: None, Partial, Half-day, Full-day
- Calculates remaining hours based on 42-hour weekly target
- 42-hour policy support with automatic leave deductions
- Simple, clean popup UI
- Refresh button to reload data instantly
- Reset option for manual tracking

## How the 42-hour policy is calculated

- Weekly target: **42 hours** (2520 minutes)
- Full day = 8 hours 30 minutes (510 minutes) → deducted if full leave
- Half day = 4 hours 30 minutes (270 minutes) → deducted if half leave
- Partial day worked = 6 hours 30 minutes (390 minutes) → partial deduction
- Remaining = Target – (Leaves deducted) – (Actual worked hours)

Extension shows real-time status: green when completed, orange when pending.

### Tech Stack

- Manifest V3
- Plain JavaScript (no frameworks)
- Chrome extension APIs (`chrome.tabs`, `chrome.runtime`)
- Direct fetch from Keka internal API(Read Only)

### How to update / repack

1. Make changes
2. Reload in chrome://extensions/
3. To share new version: Pack extension using your .pem key

## License

MIT License – feel free to modify and use personally.

<!-- ## Support / Donate

If this extension saves you time or helps you meet the 42-hour target, consider buying me a coffee! ☕

<a href="https://www.buymeacoffee.com/YOUR_USERNAME" target="_blank">
  <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" width="180">
</a> -->

Made with ❤️ in India  
Urvashi –

Last updated: February 2026
