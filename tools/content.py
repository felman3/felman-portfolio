"""Hand-written content for the page. Every fact here traces to a database export, the code repositories,
the LayRate manuscript, the certificates themselves, or GitHub as of the snapshot date."""

LEVELS = {3: "used in a live project", 2: "used in team or course projects", 1: "familiar, still learning"}

GH = "https://github.com/"
SPECTRA = GH + "felman3/Steal-An-Egg-Diff"

SKILLS = [
    ("Backend", [
        ("php", "PHP", 3, "Doon’s back end, first in plain PHP and now on Laravel 12 with PHP 8.2, on the same database.", [
            ("Doon, the full case study", "Built alone", "#doon"),
            ("The original plain-PHP code", "github.com/Felman05/my-app", GH + "Felman05/my-app"),
            ("The Laravel 12 + React code", "github.com/felman3/doon-app2", GH + "felman3/doon-app2")]),
        ("laravel", "Laravel", 3, "Doon runs on Laravel 12: routes, an EnsureRole middleware, controllers and rate limits. LayRate’s app is Laravel 12 too.", [
            ("Doon’s request paths", "Architecture diagram", "#doon-architecture"),
            ("How Doon’s features work", "Implementation notes", "#doon-build"),
            ("LayRate", "Team capstone, Laravel 12", "#layrate")]),
        ("api", "API development", 3, "Doon’s api/ routes return JSON for the chatbot, weather and packing lists, and the back end calls the Gemini and OpenWeather APIs.", [
            ("Doon’s request paths", "api/ routes and external APIs", "#doon-architecture"),
            ("The AI assistant pipeline", "Gemini with backup models and a database fallback", "#doon-build")]),
        ("security", "Web security", 3, "Prepared statements, CSRF tokens, bcrypt, role checks, upload checks and rate limits, all in Doon.", [
            ("Doon’s security notes", "Implementation notes", "#doon-build")]),
        ("python", "Python", 1, "Familiar. LayRate’s forecasting models and serial bridge are written in Python; my part of that project was the database.", [
            ("LayRate forecasting", "Team result", "#layrate-forecast")]),
        ("java", "Java", 1, "Familiar. No project on this page uses it.", []),
        ("cpp", "C++", 1, "Familiar. No project on this page uses it.", []),
    ]),
    ("Database", [
        ("mysql", "MySQL", 3, "The database behind all three projects on this page.", [
            ("Doon’s schema", "26 tables, 35 foreign keys, designed by me", "#doon-db"),
            ("LayRate’s database", "37 tables; I helped build it", "#layrate-db"),
            ("Riders’ Choice tier trigger", "AFTER INSERT on points_ledger", "#riders-trigger"),
            ("IT Specialist – Databases", "Certiport, 2025", "#cert-certiport-databases")]),
        ("mariadb", "MariaDB", 3, "Doon’s live database runs on MariaDB at Hostinger: the same schema and SQL as MySQL.", [
            ("Doon’s schema", "From the live database export", "#doon-db")]),
        ("dbdesign", "Database design", 3, "Tables, keys and relationships first, pages second. Doon’s schema has three hub tables that everything links to.", [
            ("Doon’s ER diagram", "26 tables, 35 foreign keys", "#doon-db"),
            ("LayRate’s ER diagram", "37 tables, 49 foreign keys", "#layrate-db"),
            ("IT Specialist – Databases", "Certiport, 2025", "#cert-certiport-databases")]),
        ("sql", "SQL", 3, "Joins, aggregates, JSON columns and triggers.", [
            ("Queries against Doon’s schema", "With their results", "#doon-sql"),
            ("Doon’s recommendation ranking", "ORDER BY generation score, then browsing, then rating", "#doon-build"),
            ("The trigger that re-totals the ledger", "Riders’ Choice", "#riders-trigger")]),
    ]),
    ("Frontend", [
        ("js", "JavaScript", 3, "Doon’s front end, including its Chart.js dashboards and Google Maps pages.", [
            ("Doon’s screens", "Public site and three portals", "#doon-screens")]),
        ("react", "React", 3, "Doon’s pages are React 19 components, rendered through Inertia from Laravel.", [
            ("Doon’s screens", "React 19 + Inertia", "#doon-screens"),
            ("doon-app2 on GitHub", "Laravel 12 + React", GH + "felman3/doon-app2"),
            ("SPECTRA on GitHub", "A course dashboard in React and TypeScript", SPECTRA)]),
        ("ts", "TypeScript", 2, "Course projects on GitHub, including SPECTRA, an analytics dashboard in React and TypeScript.", [
            ("SPECTRA on GitHub", "React, TypeScript, Vite, Supabase", SPECTRA),
            ("react_native_api on GitHub", "An Expo (React Native) app", GH + "felman3/react_native_api")]),
        ("html", "HTML", 3, "Doon’s public site and portals.", [
            ("Doon’s screens", "doon-app.com", "#doon-screens")]),
        ("css", "CSS and Tailwind", 3, "Doon and LayRate are both styled with Tailwind CSS.", [
            ("Doon’s screens", "Tailwind CSS 4", "#doon-screens"),
            ("LayRate’s screens", "Team capstone", "#layrate-screens")]),
    ]),
    ("Data and analytics", [
        ("analysis", "Data analysis", 3, "Doon’s admin analytics and monthly province reports, and a Certiport certification in data analytics.", [
            ("Doon’s analytics and reporting", "Implementation notes", "#doon-build"),
            ("IT Specialist – Data Analytics", "Certiport, 2026", "#cert-certiport-data-analytics"),
            ("Data Analytics Essentials", "Cisco Networking Academy, 30 hours", "#cert-data-analytics-essentials")]),
        ("viz", "Data visualization", 3, "Chart.js dashboards in Doon’s admin portal.", [
            ("Doon’s admin screens", "Engagement analytics", "#doon-screens")]),
        ("forecast", "Forecasting", 2, "LayRate’s XGBoost and SARIMA models, a team result. I worked on the database the models read from.", [
            ("LayRate forecasting results", "4.33% MAPE on a 32-day holdout", "#layrate-forecast")]),
        ("ba", "Business analytics", 2, "My major. Coursework includes SPECTRA, an analytics dashboard, plus the Certiport Data Analytics certification.", [
            ("Education", "BS IT, major in Business Analytics", "#education"),
            ("SPECTRA on GitHub", "Course analytics dashboard", SPECTRA),
            ("IT Specialist – Data Analytics", "Certiport, 2026", "#cert-certiport-data-analytics")]),
        ("excel", "Microsoft Excel", 2, "Covered in the Data Analytics Essentials course.", [
            ("Data Analytics Essentials", "Cisco Networking Academy", "#cert-data-analytics-essentials")]),
    ]),
    ("Tools", [
        ("git", "Git and GitHub", 3, "Every project on this page is on GitHub.", [
            ("GitHub activity", "Calendar and repositories", "#code"),
            ("github.com/felman3", "Profile", GH + "felman3")]),
        ("hostinger", "Hostinger", 3, "Doon is deployed on Hostinger with a MariaDB database and its own domain.", [
            ("doon-app.com", "Live", "https://doon-app.com/")]),
        ("vercel", "Vercel", 3, "This portfolio is hosted on Vercel, and so is SPECTRA’s demo.", [
            ("SPECTRA on GitHub", "Links its Vercel demo", SPECTRA)]),
        ("xampp", "XAMPP", 1, "Local Apache, PHP and MySQL for development.", []),
        ("netbeans", "NetBeans", 1, "Familiar. No project on this page uses it.", []),
    ]),
]

CERTS = [
    # featured
    dict(id="it-passport", title="IT Passport", issuer="PhilNITS, under ITPEC", issuer_short="PhilNITS", date="Passed the October 25, 2026 exam", note="The certificate hasn’t been issued yet.", feat=True),
    dict(id="certiport-databases", img="certiport-databases", title="IT Specialist – Databases", issuer="Certiport, a Pearson VUE business", issuer_short="Certiport", date="May 14, 2025", code="wysXL-48e2", verify="https://verify.certiport.com", feat=True),
    dict(id="certiport-data-analytics", img="certiport-data-analytics", title="IT Specialist – Data Analytics", issuer="Certiport, a Pearson VUE business", issuer_short="Certiport", date="May 25, 2026", note="Valid for five years.", code="w9vN6-H9e3", verify="https://verify.certiport.com", feat=True),
    # courses, Cisco Networking Academy
    dict(id="data-analytics-essentials", img="data-analytics-essentials", title="Data Analytics Essentials", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="May 20, 2025", hours=30, group="Data and AI"),
    dict(id="intro-data-science", img="intro-data-science", title="Introduction to Data Science", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Nov 30, 2025", hours=6, group="Data and AI"),
    dict(id="apply-ai-customer-reviews", img="apply-ai-customer-reviews", title="Apply AI: Analyze Customer Reviews", issuer="Batangas State University, through Cisco Networking Academy", issuer_short="BatStateU via NetAcad", date="Oct 25, 2025", hours=6, group="Data and AI"),
    dict(id="ai-fundamentals-ibm", img="ai-fundamentals-ibm", title="AI Fundamentals with IBM SkillsBuild", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Nov 29, 2025", hours=10, group="Data and AI"),
    dict(id="intro-modern-ai", img="intro-modern-ai", title="Introduction to Modern AI", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Nov 29, 2025", hours=6, group="Data and AI"),
    dict(id="english-for-it-1", img="english-for-it-1", title="English for IT 1", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Nov 26, 2025", hours=50, group="Communication"),
    dict(id="english-for-it-2", img="english-for-it-2", title="English for IT 2", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Nov 27, 2025", hours=50, group="Communication"),
    dict(id="ccna-srwe", img="ccna-srwe", title="CCNA: Switching, Routing, and Wireless Essentials", issuer="Batangas State University, through Cisco Networking Academy", issuer_short="BatStateU via NetAcad", date="Jul 15, 2025", hours=70, group="Networking"),
    dict(id="intro-packet-tracer", img="intro-packet-tracer", title="Introduction to Packet Tracer", issuer="Cisco Networking Academy", issuer_short="Cisco NetAcad", date="Sep 6, 2024", group="Networking"),
]

DOON_SHOTS = [
    ("Public site", [
        dict(img="doon-home", title="Landing page", cap="The live site at doon-app.com. Anyone can browse places and start planning without an account.",
             alt="Doon's landing page: 'Discover the heart of CALABARZON' over a dark green background, with photos of destinations, a Plan my trip button, and counts of 81 places and 5 provinces."),
        dict(img="doon-provinces", title="Provinces", cap="Five provinces, one trip. Each province card leads to its places.",
             alt="Doon's 'Where do you want to go?' section with photo cards for Batangas, Cavite, Laguna, Quezon and Rizal."),
    ]),
    ("Tourist", [
        dict(img="doon-recommend", title="Recommendations", cap="Tourists set a budget, province, activity and who they’re travelling with. Places they’ve already viewed are skipped.",
             alt="Doon's recommendations form with budget, province, activity, travelling-as, people and days fields, and a Find my places button."),
        dict(img="doon-itinerary", title="Trip planner", cap="Stops laid out day by day, with a timeline and a map view.",
             alt="A three-day trip in Doon: Taal Volcano and Taal Lake on day 1, Nasugbu White Beach on day 2, Lobo Marine Wildlife Sanctuary on day 3."),
        dict(img="doon-assistant", title="AI assistant", cap="Doon AI while Gemini was out of quota: it still answers, with destinations from its own database.",
             alt="Doon AI chat: asked to recommend beaches in Batangas while Gemini is unavailable, it lists beaches from the platform's database with price range and rating."),
    ]),
    ("Local business", [
        dict(img="doon-listing", title="New listing", cap="Businesses submit a listing with price, capacity and opening days. An admin reviews each one before it goes live.",
             alt="Doon's New listing form for local businesses: title, type, description, photos, price and capacity, price range, contact number and weekly availability."),
    ]),
    ("Admin", [
        dict(img="doon-approvals", title="Listing approvals", cap="Admins approve or reject what businesses submit, with recent decisions on the side.",
             alt="Doon's admin listing approvals page showing a pending tour package with Reject and Approve buttons and a list of recently approved listings."),
        dict(img="doon-insights", title="Engagement analytics", cap="Chart.js dashboards: event types, recommendation budgets, generations, ratings, trip status and trips per province.",
             alt="Doon's admin engagement charts: bar charts of event types, recommendation budgets and ratings, and donut charts of generations and trip status."),
    ]),
    ("Mobile", [
        dict(pair=["doon-m-home", "doon-m-dash"], title="On a phone", cap="The public landing page and a signed-in tourist’s home screen at phone width.",
             alt=["Doon's landing page on a phone.", "A tourist's home screen in Doon on a phone, with saved places, planned trips and a personalised recommendations card."]),
    ]),
]

LR_SHOTS = [
    dict(img="lr-dashboard", title="Dashboard", cap="Today’s hen-day rate, eggs per cage and the production history."),
    dict(img="lr-eggs", title="Egg management", cap="A daily egg-log calendar with monthly totals."),
    dict(img="lr-forecast", title="Forecast", cap="Forecasts for the whole farm, a cage or a breed, 7 to 30 days ahead."),
    dict(img="lr-environment", title="Environment", cap="Coop temperature and humidity against their optimal ranges, per cage."),
    dict(img="lr-feeds", title="Feeds", cap="Feed batches, daily consumption and the feed conversion ratio."),
    dict(img="lr-cages", title="Cages", cap="The farm layout: cages, slots and sensor coverage."),
    dict(img="lr-hardware", title="Hardware", cap="Sensors, relays and IR beams, with status and last reading."),
    dict(img="lr-reports", title="Reports", cap="Printable production reports by cage and day."),
]

ICONS = {
    "sensor": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 9v8M22 9v8"/><path d="M6.5 13h13" stroke-dasharray="2 2.2"/><circle cx="13" cy="13" r="2.4"/></svg>',
    "chip": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="6.5" y="6.5" width="13" height="13" rx="1.5"/><path d="M10 3.5v3M13 3.5v3M16 3.5v3M10 19.5v3M13 19.5v3M16 19.5v3M3.5 10h3M3.5 16h3M19.5 10h3M19.5 16h3"/></svg>',
    "board": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3.5" y="6" width="19" height="14" rx="1.5"/><rect x="7" y="9.5" width="6" height="6" rx=".8"/><path d="M16 10h3.5M16 13h3.5M16 16h3.5"/></svg>',
    "db": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><ellipse cx="13" cy="6.5" rx="7.5" ry="2.8"/><path d="M5.5 6.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M5.5 13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/></svg>',
    "model": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M4 20.5h18"/><path d="M5 17l4.5-5 4 3 6.5-8"/><path d="M15 7h5v5" /></svg>',
    "screen": '<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3.5" y="5" width="19" height="14" rx="1.5"/><path d="M9.5 22.5h7M13 19v3.5M7 14.5l3-3 2.5 2 5-4.5"/></svg>',
}

PIPE = [
    dict(icon="sensor", name="Sensors", sub="IR break-beam · DHT22", text="An infrared break-beam pair counts eggs as they roll out of the cage (the prototype has one, on one collection slot). A DHT22 reads coop temperature and humidity."),
    dict(icon="chip", name="Arduino Uno R3", sub="Microcontroller", text="Reads the sensors, sends each reading to the Pi over USB serial, and switches the fan relay."),
    dict(icon="board", name="Raspberry Pi 5", sub="Local server and hotspot", text="A Python serial bridge posts readings to the Laravel API, queuing and retrying if it doesn’t answer."),
    dict(icon="db", name="MySQL", sub="37 tables · my part", text="Egg counts, sensor readings, feed records and forecasts all land here. <code>production_logs</code> holds 20,856 records.", cls="is-db"),
    dict(icon="model", name="Python forecasting", sub="XGBoost · SARIMA", text="Reads production history from MySQL and forecasts daily egg counts up to 30 days ahead."),
    dict(icon="screen", name="Laravel dashboard", sub="Over the farm’s Wi-Fi", text="Production, environment, feeds, forecasts and reports in the browser, with no internet needed."),
]

REPOS = [
    dict(name="doon-app2", url=GH + "felman3/doon-app2", lang="JavaScript, PHP", pushed="Nov 29, 2026", desc="Doon on Laravel 12, React 19 and Inertia, on the same database as the original."),
    dict(name="my-app", url=GH + "Felman05/my-app", lang="PHP", pushed="Apr 28, 2026", desc="The original Doon in plain PHP, with admin, API, local business and tourist folders. Under the Felman05 account."),
    dict(name="Steal-An-Egg-Diff", url=SPECTRA, lang="TypeScript", pushed="Nov 23, 2026", desc="SPECTRA, an analytics dashboard for a Business Analytics course, in React, TypeScript, Vite and Supabase, on synthetic data.", demo=True),
    dict(name="react_native_api", url=GH + "felman3/react_native_api", lang="TypeScript", pushed="Jul 8, 2026", desc="An Expo (React Native) app; the README links a video demo."),
]

RIDERS_GROUPS = [
    ("Customers and tiers", ["customers", "tiers", "users", "branches"]),
    ("Points and transactions", ["points_ledger", "transactions", "transaction_items", "products", "dynamic_point_rules"]),
    ("Rewards", ["rewards", "reward_redemptions", "vouchers", "reward_audit"]),
    ("Engagement", ["challenges", "customer_challenges", "challenge_progress_log", "badges", "customer_badges", "notifications"]),
    ("Insights and safety", ["recommendations", "fraud_flags", "analytics_events", "admin_audit"]),
]

QUERIES = [
    dict(name="Beaches in Quezon", numeric=False, sql="""SELECT d.name
FROM destinations d
JOIN provinces p ON p.id = d.province_id
JOIN activity_categories c ON c.id = d.category_id
WHERE p.name = 'Quezon'
  AND c.name = 'Beach & Water'
ORDER BY d.name;""", cols=["name"], rows=[[x] for x in [
        "Borawan Island Padre Burgos Quezon", "Burdeos Islands Quezon", "Cagbalete Island Mauban Quezon", "Jomalig Island Quezon",
        "Padre Burgos Marine Reserve Dampalitan", "Pagbilao Grande and Chico Islands", "Perez Island Atimonan Quezon", "Real Infanta Beaches Quezon"]]),
    dict(name="Places per category", numeric=True, sql="""SELECT c.name AS category, COUNT(*) AS places
FROM destinations d
JOIN activity_categories c ON c.id = d.category_id
GROUP BY c.name
ORDER BY places DESC;""", cols=["category", "places"], rows=[
        ["Nature & Outdoor", 22], ["Cultural & Heritage", 20], ["Beach & Water", 18], ["Adventure & Sports", 11],
        ["Food & Dining", 5], ["Wellness & Spa", 3], ["Events & Festivals", 2]]),
    dict(name="Most-referenced tables", numeric=True, sql="""SELECT REFERENCED_TABLE_NAME AS table_name,
       COUNT(*) AS foreign_keys
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IS NOT NULL
GROUP BY REFERENCED_TABLE_NAME
ORDER BY foreign_keys DESC
LIMIT 3;""", cols=["table_name", "foreign_keys"], rows=[["users", 14], ["provinces", 7], ["destinations", 6]]),
]

# the three rows in the Riders' Choice export's rewards table (title, category, points_cost, status)
RIDERS_REWARDS = [
    dict(title="10% off Car Wash", category="Service", cost=200, status="Upcoming"),
    dict(title="20% off Clutch Disc", category="Parts", cost=250, status="Active"),
    dict(title="10% off Discount", category="Special Offer", cost=300, status="Active"),
]
