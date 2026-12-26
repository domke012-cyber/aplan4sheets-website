/* Fictional Northstar Planning fixture, whole USD. No Anaplan or Google Sheets requests.
   Figures match assets/product/14-writeback-review-preview.svg; Total Expense is the sum of the three line items. */
window.WriteBackData = {
  model: 'Northstar Planning',
  report: 'FY27 Forecast Input',
  user: 'planner@northstar.example',
  pages: [['Cost Center', '1020 Field Sales East'], ['Versions', 'Open Forecast']],
  periods: ['Jan 27', 'Feb 27', 'Mar 27', 'Apr 27'],
  columns: ['C', 'D', 'E', 'F'],
  firstRow: 8,
  lineItems: [
    { name: 'Salaries & Wages', loaded: [412000, 412000, 418500, 418500] },
    { name: 'Travel & Entertainment', loaded: [78200, 81400, 84000, 86000] },
    { name: 'Software Subscriptions', loaded: [126400, 126400, 126400, 126400] }
  ],
  totalLabel: 'Total Expense',
  // Two numbers typed into the report, reviewed and sent.
  edits: [
    { item: 1, period: 2, typed: 91500 },
    { item: 2, period: 3, typed: 131000 }
  ],
  // A later number the planner decides not to send.
  discarded: { item: 0, period: 1, typed: 421000 },
  limits: 'Write-back is in early access. Sending is currently limited to Anaplan Workspace Administrators. Input is for numeric cells in module pivot reports of up to 500 rows, 100 columns and 2,000 cells. Formatted UX, combined, grouped and linked-filter reports do not take input yet.',
  journey: {
    heading: 'Your write-back walkthrough is complete',
    detail: 'Use the guide to follow the same steps in your own Google Sheet. Write-back is in early access for Anaplan Workspace Administrators.',
    href: '/guide.html#go-further', label: 'Open the write-back steps →', guide: '/guide.html',
    alternative: { href: '/demo/dashboards.html', label: 'See how a dashboard is created →' }
  },
  steps: [
    {
      name: 'Allow input',
      heading: 'Turn input on in the pivot window.',
      caption: 'In the pivot window, for a new report or through Repivot, tick Allow input in this report under Writeback, then choose Apply Changes. The report is refreshed when input is switched on.',
      tip: 'Write-back is in early access. Sending is currently limited to Anaplan Workspace Administrators.',
      duration: 3500
    },
    {
      name: 'See the editable cells',
      heading: 'Cells you can change are shaded pale yellow.',
      caption: 'The cells Anaplan lets you change are shaded pale yellow. Formulas, totals and read-only periods stay locked, so Total Expense is not shaded.',
      tip: 'Input is for numeric cells in module pivot reports of up to 500 rows, 100 columns and 2,000 cells.',
      duration: 3500
    },
    {
      name: 'Type your numbers',
      heading: 'Type directly into the report.',
      caption: 'Type your numbers into the shaded cells. Here Travel & Entertainment for Mar 27 changes from 84,000 to 91,500 and Software Subscriptions for Apr 27 from 126,400 to 131,000. Nothing has been sent to Anaplan yet.',
      tip: 'A cell counts as changed only when it differs from the value the last refresh loaded.',
      duration: 3500
    },
    {
      name: 'Refresh is held',
      heading: 'A refresh never overwrites edits you have not sent.',
      caption: 'If you refresh now, the report is not refreshed. A report with unsent edits will not refresh until you send or discard them, so the two typed numbers stay exactly as you entered them.',
      tip: 'Other reports in the same refresh still run. Only the report with unsent input is held.',
      duration: 3500
    },
    {
      name: 'Review each change',
      heading: 'Compare every change with the value now in Anaplan.',
      caption: 'Open the Write back to Anaplan review. Each changed cell is listed with its Loaded value, the value In Anaplan now and your Typed value. Two changes are ready to send and none are kept in the Sheet.',
      tip: 'Open the review from the Write-back card in the sidebar, or from Extensions → aPlan4Sheets → Review input sheet changes.',
      duration: 3500
    },
    {
      name: 'Send and read back',
      heading: 'Send with your own Anaplan login.',
      caption: 'Choose Send 2 changes. The values are sent with your own Anaplan login, and each sent cell is read back from Anaplan before the send is reported as confirmed.',
      tip: 'Numbers only. No AI feature can send values to Anaplan.',
      duration: 3500
    },
    {
      name: 'See the confirmed report',
      heading: 'The report refreshes with the confirmed values.',
      caption: 'After the confirmation the report refreshes, so its totals update. Total Expense is now 636,400 for Mar 27 and 635,500 for Apr 27, and no changes are waiting to be sent.',
      tip: 'The two cells are pale yellow again: they hold the values Anaplan now has.',
      duration: 3500
    },
    {
      name: 'Discard instead',
      heading: 'Discard an edit you do not want to send.',
      caption: 'Changed your mind about a number? Choose Discard in the review. Here 421,000 typed for Salaries & Wages in Feb 27 goes back to the loaded 412,000, and nothing is sent to Anaplan.',
      tip: 'After a send or a discard, the report refreshes normally again.',
      duration: 3500
    }
  ]
};
