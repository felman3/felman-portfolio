"""Rebuilds the portfolio's résumé (site/Felman-Eleponga-Resume.pdf) from the same text as the Dec 2026 version,
with these changes: OJT availability (February 2027) added; phone number and street address removed from this public copy;
LayRate test results stated run by run (no combined "54 of 54").
usage (from this folder): python3 build_site_resume.py ../../src/static/Felman-Eleponga-Resume.pdf
Layout and CSS follow build_resumes.py (Lato, navy section rules, A4 one page)."""
import html, sys
from weasyprint import HTML
E = html.escape

CSS = """
@font-face{font-family:'Lato';src:url(Lato-Regular.woff);font-weight:400;font-style:normal}
@font-face{font-family:'Lato';src:url(Lato-Bold.woff);font-weight:700;font-style:normal}
@page{size:A4;margin:10.5mm 13.2mm 9mm 13.2mm}
*{box-sizing:border-box}
body{margin:0;font-family:'Lato';font-size:9.3pt;line-height:1.27;color:#222}
h1{margin:0;font-size:23pt;line-height:1.1;font-weight:700;color:#1a1a1a}
.sub{margin:2pt 0 4pt;font-size:10.6pt;font-weight:700;color:#2E3A4D}
.sub span{font-weight:400;font-size:9.6pt;color:#444}
.contact{margin:0;font-size:9pt;line-height:1.5;color:#333}
.sep{color:#8a93a3;padding:0 4pt}
a{color:#2E3A4D;text-decoration:none}
h2{margin:7pt 0 3pt;padding-bottom:1.6pt;border-bottom:1.3pt solid #2E3A4D;font-size:9.8pt;font-weight:700;letter-spacing:.055em;text-transform:uppercase;color:#1a1a1a}
p{margin:0}
.skills p{margin:0 0 1.6pt}
.proj{margin:0 0 4pt}
.proj-title{font-weight:700;margin:0}
.tech{margin:.8pt 0 1pt;font-size:8.8pt;color:#555}
ul{margin:0;padding:0 0 0 13pt}
li{margin:0 0 1.2pt;padding-left:1pt}
.certs p{margin:0 0 1.2pt}
"""
S = '<span class="sep">|</span>'
# Public copy: email is the only contact method (no phone number, no street address)
CONTACT = (f'Email: <a href="mailto:felmaneleponga0030@gmail.com">felmaneleponga0030@gmail.com</a>{S}GitHub: <a href="https://github.com/felman3">github.com/felman3</a><br>'
           f'Location: Lian, Batangas, Philippines{S}Portfolio: <a href="https://felman-portfolio.vercel.app">felman-portfolio.vercel.app</a>')
SUMMARY = ("Information Technology student majoring in Business Analytics who builds database-driven web applications. Built Doon, a live tourism platform "
           "for CALABARZON, end to end: a 26-table MySQL database, a back end first written in plain PHP and now running on Laravel 12 with a React front end, "
           "and a Gemini-powered travel assistant. Passed the PhilNITS IT Passport exam; Certiport-certified in Databases and Data Analytics. Seeking an "
           "internship or entry-level role in software development, data, or IT.")
SKILLS = [("Programming", "PHP, Python, JavaScript, TypeScript, HTML, CSS"),
          ("Frameworks", "Laravel, React (with Inertia), Tailwind CSS"),
          ("Databases", "SQL, MySQL, relational database design, data modeling, JSON data in MySQL"),
          ("Data &amp; Analytics", "Data cleaning, data visualization (Chart.js), Microsoft Excel, descriptive statistics, AI-assisted analysis"),
          ("Web &amp; APIs", "REST/JSON APIs, Gemini API, OpenWeather API, Google Maps API, web security basics"),
          ("Tools &amp; Foundations", "Git &amp; GitHub, Google Cloud Platform, networking (CCNA), English for IT (B2)")]
PROJECTS = [
 ("Doon – Smart Tourism Platform for CALABARZON", f"Laravel, React, MySQL, Gemini API, Google Maps API{S}<a href='https://doon-app.com'>doon-app.com</a>", [
  "Built a live tourism platform end to end, with portals for tourists, local businesses, and admins, covering 81 destinations across CALABARZON; first in plain PHP, then moved to Laravel 12 and React on the same database.",
  "Designed a 26-table MySQL database with 35 foreign-key relationships for destinations, itineraries, reviews, business listings, recommendations, and analytics.",
  "Integrated a Gemini-powered travel assistant that answers from live database records and OpenWeather forecasts, and falls back to database-only answers when the API quota runs out.",
  "Developed personalized recommendations ranked by generation-based appeal scores and browsing history, plus a Chart.js analytics dashboard and monthly reports for each province."]),
 ("LayRate – Offline Egg-Production Monitoring &amp; Forecasting System (Team Capstone, 2026)", "Laravel, MySQL, Python, Raspberry Pi 5, Arduino", [
  "Helped build the 37-table MySQL database (49 foreign keys) for our team's offline system, which monitors 528 hens across 132 cage slots on a layer farm in Nasugbu, Batangas.",
  "Team forecasting result: XGBoost reached 4.33% MAPE on a 32-day holdout, against a 4.62% SARIMA baseline.",
  "Team testing: 24 of 24 Playwright and Python tests (Sep 16) and 30 of 30 Postman API cases passed; a later Playwright re-run after code and data changes passed 11 of 21. Load tests recorded 0 errors across 7,479 requests from 50 concurrent users."]),
 ("Riders' Choice (Valorix) – Loyalty &amp; Rewards Platform", f"PHP, MySQL{S}<a href='https://riderschoice.mllsys.com'>riderschoice.mllsys.com</a>", [
  "Contributed to a live loyalty platform built on a points ledger with 5 database triggers that update points automatically on every transaction, supporting RFM segmentation, fraud scoring, and recommendations."]),
]
CERTS = ["<b>IT Passport (IP)</b> – PhilNITS / ITPEC (Passed October 2026)", "<b>IT Specialist in Databases</b> – Certiport (Certified 2025)",
         "<b>IT Specialist in Data Analytics</b> – Certiport (Certified 2026, valid through 2031)"]
COURSES = ("Data Analytics Essentials (30 hrs), Introduction to Data Science, Introduction to Modern AI, AI Fundamentals with IBM SkillsBuild, "
           "CCNA: Switching, Routing &amp; Wireless Essentials (70 hrs), Introduction to Packet Tracer, English for IT 1 &amp; 2 (B2) – Cisco Networking Academy; "
           "Apply AI: Analyze Customer Reviews – Batangas State University (2025)")
proj = "".join(f'<div class="proj"><p class="proj-title">{t}</p><p class="tech">{te}</p><ul>' + "".join(f"<li>{E(b)}</li>" for b in bs) + "</ul></div>" for t, te, bs in PROJECTS)
page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Felman Eleponga - Resume</title><meta name="author" content="Felman Eleponga">
<style>{CSS}</style></head><body>
<h1>Felman Eleponga</h1>
<p class="sub">IT &amp; Business Analytics Student <span>· Available for a 500-hour OJT from February 2027</span></p>
<p class="contact">{CONTACT}</p>
<h2>Summary</h2><p>{E(SUMMARY)}</p>
<h2>Education</h2><p><b>BS in Information Technology – Business Analytics</b><br>Batangas State University – The National Engineering University (ARASOF-Nasugbu){S}2023 – 2027</p>
<h2>Technical Skills</h2><div class="skills">{''.join(f'<p><b>{k}:</b> {v}</p>' for k, v in SKILLS)}</div>
<h2>Projects</h2>{proj}
<h2>Certifications</h2><div class="certs">{''.join(f'<p>{c}</p>' for c in CERTS)}</div>
<h2>Courses &amp; Training</h2><p>{COURSES}</p>
<h2>Languages</h2><p>English, Filipino, Italian</p>
</body></html>"""
doc = HTML(string=page, base_url=".").render()
print("pages", len(doc.pages))
doc.write_pdf(sys.argv[1])
