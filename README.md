# CLSZ website (installable, works offline)

Plain HTML, CSS and JavaScript. No PHP, no database, so the WordPress mysqli error cannot affect it.

## Deploy
1. Upload the contents of this folder to the web root (or a subfolder) of the host.
2. Serve over HTTPS. Browsers only install the app and enable offline mode on HTTPS (localhost also works for testing).
3. Open the site once online. The pages are then saved on the device and keep working offline.
4. On Chrome/Edge/Android an "Install app" link appears in the top bar. On iPhone: Share, then Add to Home Screen.

## Update content
- Register: edit `data/register.json`. Each entry: name, category (Land Surveyor, Non-practising Land Surveyor, Land Surveyor-in-Training or Land Survey Technician), sector, firm, address, town, email (a list) and phone. Update `asOf` and `counts` at the same time.
- Notices: edit `data/notices.json`. Each item: title, date (YYYY-MM-DD), category (Council notice, Vacancy or Procurement), optional url and closing date.
- Legislation PDFs: put them in a `docs` folder, then link them in `legislation.html`.
- Text in square brackets is a placeholder for the Council to fill in.
- After any change to a page, CSS or JS file, increase `VERSION` in `sw.js` (for example clsz-v2). Data files update by themselves when online.

## Notes
- The contact and complaint forms open the visitor's email app with a prepared message, so no server is needed. The recipient is info@counciloflandsurveyors.co.zw; the logo letterhead shows landsurveyorscouncil@yahoo.com, so confirm which address the Council wants.
- A secure member login needs a server and is not included.
- If pages are added, add them to the PRECACHE list in `sw.js` or re-run the build.
