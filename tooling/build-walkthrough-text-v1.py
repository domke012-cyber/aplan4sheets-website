"""Write the readable text version under each narrated walkthrough.

Steps come from assets/walkthrough-narration-v4.json, so the page text and the voice-over stay the same.
Run again after changing the narration: python3 tooling/build-walkthrough-text-v1.py
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MARKET = 'https://workspace.google.com/marketplace/app/aplan4sheets/751768451107'
START, END = '<!-- walkthrough-text:start -->', '<!-- walkthrough-text:end -->'
# page: (heading, introduction, [(link, label), ...])
PAGES = {
    'marketplace-install': ('Install the Anaplan connector for Google Sheets', 'How to get aPlan4Sheets from the Google Workspace Marketplace and open it in Google Sheets for the first time.', [('/guide.html#step-1', 'Installation steps in the setup guide'), ('/demo/oauth-client.html', 'Create the Anaplan OAuth client')]),
    'oauth-setup': ('Set up Anaplan OAuth in Google Sheets', 'How an organization enters its Anaplan OAuth client details in aPlan4Sheets, verifies them and signs in.', [('/guide.html#step-3', 'Sign-in options in the setup guide'), ('/security.html', 'How credentials are stored')]),
    'setup': ('Connect Google Sheets to an Anaplan model', 'How to open the sidebar, sign in to Anaplan and choose the tenant, workspace and model to report on.', [('/guide.html#step-4', 'Model setup in the guide'), ('/blog/connect-anaplan-to-google-sheets.html', 'How to connect Anaplan to Google Sheets')]),
    'pivot': ('Build an Anaplan pivot in Google Sheets', 'How to turn an Anaplan module view into a Google Sheets report with the rows, columns, page selections, line items and time periods you choose.', [('/demo/pivot-workflow.html', 'Try the hands-on pivot workflow'), ('/guide.html#step-5', 'Create your first report')]),
    'multi-module': ('Combine Anaplan modules in one Google Sheet', 'How to add a second compatible module to a pivot so measures from both line up in a single sheet.', [('/demo/pivot.html', 'Start with a single-module pivot'), ('/demo/nested-selections.html', 'Choose exact nested selections')]),
    'discovery': ('Find an Anaplan UX page and export its grid', 'How to browse your Anaplan UX apps and pages from Google Sheets and export a grid with its layout.', [('/demo/formatted-ux.html', 'Explore the full UX page to Sheet walkthrough'), ('/demo/ux-formatting.html', 'See which formatting carries over')]),
    'ux-formatting': ('Keep Anaplan UX formatting in Google Sheets', 'How supported number formats, hierarchy styles and conditional colors move from an Anaplan UX grid into a sheet.', [('/demo/formatted-ux.html', 'Explore the full UX page to Sheet walkthrough'), ('/demo/budget-review.html', 'Try an interactive budget review')]),
    'schedule': ('Schedule Anaplan data refreshes in Google Sheets', 'How to refresh connected Anaplan reports on an hourly, daily or weekly schedule.', [('/blog/anaplan-scheduled-refresh-google-sheets.html', 'More on scheduled refresh'), ('/guide.html#step-7', 'Refresh steps in the setup guide')]),
    'llm-agent': ('Ask questions about Anaplan data with AI Analyst', 'How to ask a plain-English question about your Anaplan model, check the answer and export it to Google Sheets after review.', [('/security.html', 'How AI features handle your data'), ('/demos.html#explore-ai', 'All AI walkthroughs')]),
}
# The recorded voice-over uses the earlier listing name.
TEXT_ONLY = {'marketplace-install-1': 'Find aPlan4Sheets in Google Workspace Marketplace. This is a simulated listing, not an interactive installer.'}


def main():
    clips = {c['file'][:-4]: c['text'] for c in json.loads((ROOT / 'assets/walkthrough-narration-v4.json').read_text())['clips']}
    for page, (heading, intro, links) in PAGES.items():
        steps = [TEXT_ONLY.get(k, t) for k, t in clips.items() if re.fullmatch(re.escape(page) + r'-\d+', k)]
        esc = lambda t: html.escape(t, quote=False)
        block = '\n'.join([
            START, '<section id="walkthrough-text" class="walkthrough-text" aria-labelledby="walkthroughTextHeading">', '  <div>',
            f'    <h1 id="walkthroughTextHeading">{esc(heading)}</h1>', f'    <p>{esc(intro)}</p>', '    <h2>Steps in this walkthrough</h2>', '    <ol>',
            *[f'      <li>{esc(s)}</li>' for s in steps], '    </ol>', '    <p class="walkthrough-text-links">',
            *[f'      <a href="{href}">{esc(label)}</a>' for href, label in links],
            f'      <a href="{MARKET}" target="_blank" rel="noopener">Install from Marketplace</a>', '    </p>',
            '    <p class="walkthrough-text-note">The walkthrough is a simulation with fictional data.</p>', '  </div>', '</section>', END])
        path = ROOT / 'demo' / f'{page}.html'
        source = path.read_text()
        if START in source:
            source = re.sub(re.escape(START) + '.*?' + re.escape(END), lambda _: block, source, flags=re.S)
        else:
            source = source.replace('</body>', block + '\n</body>')
            source = source.replace('</head>', '<link rel="stylesheet" href="../assets/walkthrough-text-v1.css">\n</head>', 1)
        path.write_text(source)


if __name__ == '__main__':
    main()
