/* Fictional Northstar Planning fixture, USD millions. No Anaplan or Google Sheets requests.
   Figures match assets/product/13-dashboard-bridge-preview.svg; group and cost-center rows reconcile to the totals. */
window.DashboardsData = {
  model: 'Northstar Planning',
  request: 'Show an FY27 operating expense bridge from Budget to Open Forecast by functional area',
  dashboard: {
    title: 'FY27 operating expense bridge',
    subtitle: 'Budget to Open Forecast · GAAP · USD millions',
    opening: 'Budget',
    closing: 'Open Forecast',
    views: ['By functional area', 'By executive', 'By driver'],
    confirmed: 'Dec 16, 2026',
    refreshed: 'Dec 18, 2026'
  },
  scope: [
    ['Model', 'Northstar Planning'],
    ['Comparison', 'Budget to Open Forecast'],
    ['Period', 'FY27'],
    ['Grouped by', 'Functional area'],
    ['Basis', 'GAAP · USD millions']
  ],
  groups: [
    { name: 'Sales', budget: 13.2, forecast: 16.4, costCenters: [
      { name: '1020 Field Sales East', budget: 5.8, forecast: 7.2 },
      { name: '1030 Field Sales West', budget: 5.1, forecast: 6.2 },
      { name: '1090 Sales Operations', budget: 2.3, forecast: 3.0 }
    ] },
    { name: 'Research & Development', budget: 11.6, forecast: 14.0 },
    { name: 'General & Administrative', budget: 7.4, forecast: 9.0 },
    { name: 'Marketing', budget: 6.2, forecast: 5.6 },
    { name: 'Customer Success', budget: 3.6, forecast: 3.2 }
  ],
  shared: [{ title: 'FY27 headcount bridge', detail: 'Read-only · Last confirmed Dec 12, 2026' }],
  journey: {
    heading: 'Next: send values back to Anaplan',
    detail: 'See how numbers typed into a report are reviewed and read back before a send is confirmed. Write-back is in early access.',
    href: '/demo/write-back.html', label: 'See write-back with review →', guide: '/guide.html#go-further'
  },
  steps: [
    {
      name: 'Open Dashboards',
      heading: 'Start from the Dashboards card in the sidebar.',
      caption: 'With your model connected, open Dashboards in the aPlan4Sheets sidebar and choose New dashboard. My dashboards lists the ones you have created, and Shared with workbook lists dashboards shared with this workbook.',
      tip: 'This example uses the fictional Northstar Planning model. No dashboard has been created yet.',
      duration: 3500
    },
    {
      name: 'Describe the comparison',
      heading: 'Ask for the comparison in plain English.',
      caption: 'Type the comparison you want. Here the request is an FY27 operating expense bridge from Budget to Open Forecast by functional area. Then choose Create dashboard.',
      tip: 'You can ask for expense, headcount and revenue comparisons between two versions. What can be built depends on how your model is structured.',
      duration: 3500
    },
    {
      name: 'Confirm scope and reconcile',
      heading: 'The figures are reconciled before anything is saved.',
      caption: 'Check the scope your request was understood as. The figures are then read from Anaplan and reconciled to Anaplan totals before the dashboard is saved. A request that cannot be reconciled stops with an explanation instead of producing a dashboard.',
      tip: 'If a request is ambiguous, you are asked a follow-up question before anything is read.',
      duration: 3500
    },
    {
      name: 'Review the bridge',
      heading: 'The dashboard opens in a window inside Sheets.',
      caption: 'The dashboard shows the opening and closing totals and the movements between them. In this fictional example Budget is $42.0M, Open Forecast is $48.2M, and the five functional areas account for the full $6.2M increase.',
      tip: 'Sales, Research & Development and General & Administrative increase by 7.2 in total; Marketing and Customer Success decrease by 1.0.',
      duration: 3500
    },
    {
      name: 'Drill into a group',
      heading: 'Open a group to see its cost centers.',
      caption: 'Select a group to drill down. Sales rose by $3.2M across three cost centers: Field Sales East, Field Sales West and Sales Operations. Their Budget and Open Forecast amounts add up to the group totals.',
      tip: 'All functional areas returns to the full bridge.',
      duration: 3500
    },
    {
      name: 'View source',
      heading: 'View source opens the exact rows in Sheets.',
      caption: 'Choose View source to open the rows behind a figure in the dashboard source tab in Sheets. Here the three Sales cost centers are selected, so you can check the dashboard against the data that was read.',
      tip: 'The source tab is part of the workbook and follows the workbook\'s own sharing.',
      duration: 3500
    },
    {
      name: 'Refresh',
      heading: 'Refresh re-reads the same scope.',
      caption: 'Refresh reads the same scope from Anaplan again, reconciles it and updates Last confirmed. In this example nothing changed in the model, so the figures stay the same and the date moves from Dec 16 to Dec 18, 2026.',
      tip: 'Refreshing a dashboard uses your own Anaplan access.',
      duration: 3500
    },
    {
      name: 'Present',
      heading: 'Present in a window or full screen.',
      caption: 'Choose Present to show the dashboard in a window or full screen. You can also share a read-only link with people who can already open the workbook; they see the saved figures without needing their own Anaplan login.',
      tip: 'Sharing a dashboard changes no Google Drive permissions.',
      duration: 3500
    },
    {
      name: 'Reopen later',
      heading: 'Find it again under My dashboards.',
      caption: 'After you close the window, the dashboard stays in the sidebar under My dashboards with its Last confirmed date. Dashboards shared with the workbook appear under Shared with workbook.',
      tip: 'You have now followed a dashboard from request to presentation. Every figure in this walkthrough is fictional.',
      duration: 3500
    }
  ]
};
