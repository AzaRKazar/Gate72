# Three Day Jobs

**US tech jobs posted in the last three days, for international students.** Free, with no login and no ads.

### [Open the website](https://creative-assistant-670139.framer.app)

[![The Three Day Jobs home page: the headline "Catch the job before it leaves" above an airport departures board of jobs](docs/home.png)](https://creative-assistant-670139.framer.app)

## Why it exists

International students can lose hours on jobs they can't take. The visa rule may sit near the end of a long posting, and the posting may be weeks old by the time you find it.

This site shows only new jobs and puts the visa wording on the front of each one.

## What you can do on it

- **Pick an industry:** healthcare, manufacturing, logistics, energy, finance, games, government and more.
- **Search and filter** by job type, language, tools, state, experience, pay, company size and visa wording.
- **Read the stamp** on each job: citizens only, citizen or green card, clearance, export rules, may not sponsor, mentions sponsorship, no limit found, or not checked yet.
- **See the time left.** Each job stays for 72 hours after it was posted.
- **Open the company's own posting.** No middle site.
- **Make your own boarding pass** with the job you want, and post it. What you type stays in your browser.
- **Take the ride**, twelve small scenes about moving abroad as a student.

## How it works

```mermaid
flowchart LR
  A[Public company<br>job boards] --> B[build_jobs.py<br>runs on GitHub Actions]
  B --> C[jobs.json<br>on the data branch]
  C --> D[Website<br>built in Framer]
```

1. A GitHub Action is set to run every hour. GitHub sometimes starts it late.
2. `build_jobs.py` reads about 2,500 company boards on Greenhouse, Ashby, Lever, Workable, SmartRecruiters and Recruitee.
3. It keeps tech roles in the US from the last 72 hours, then labels each one with fixed word rules. No AI model is used.
4. The result replaces [`jobs.json`](https://raw.githubusercontent.com/AzaRKazar/three-day-jobs/data/jobs.json) on the `data` branch, and the website loads that file.

There is no server and no database.

## What's in here

| Path | What it holds |
|---|---|
| `build_jobs.py` | Rules for titles, places, skills and visa wording |
| `boards.py` | Readers for each type of job board |
| `boards.csv` | The company boards to read |
| `companies.csv` | Industry and size of about 1,700 companies. These are estimates |
| `industry.py` | Reads the industry from a company's name when `companies.csv` doesn't have it |
| `.github/workflows/jobs.yml` | The hourly job |
| `site/` | The website's code components |

### The website code

The page layout lives in Framer. The moving parts are React components written in TypeScript:

| File | What it does |
|---|---|
| `site/JobBoard.tsx` | Job list, search, filters, saved jobs |
| `site/FlipBoard.tsx` | Departures board at the top |
| `site/PassMaker.tsx` | Boarding pass maker |
| `site/JourneyRide.tsx` | The ride |
| `site/FounderFilm.tsx` | Short film that plays as you scroll |
| `site/ProgressPlane.tsx` | Plane that shows how far down the page you are |
| `site/Motion.tsx` | Button and menu effects |

These are copies. Changing them here does not change the live site. To reuse one, add it as a code file in a Framer project and paste the address of a `jobs.json` file into its "Data URL" box, if it has one.

## Run the job list yourself

You need Python 3.10 or newer, and no extra packages.

```
git clone https://github.com/AzaRKazar/three-day-jobs.git
cd three-day-jobs
python build_jobs.py
```

It writes `jobs.json` in the same folder.

## Please know

- The labels can be wrong. Always read the posting before you decide.
- Industries are a best guess. Some companies are still "Not sorted yet".
- "No limit found" does not mean the company sponsors visas.
- Nothing here is legal advice. Ask your international student office about your own case.
- The site is not connected to the companies listed.

## Help make it better

[Open an issue](https://github.com/AzaRKazar/three-day-jobs/issues) if you find a wrong label or industry, a missing company, or a company that sells training or placement to students. Those sellers are left out on purpose.

## Thanks

Many company boards were found through public lists by [SimplifyJobs](https://github.com/SimplifyJobs/New-Grad-Positions), [vanshb03](https://github.com/vanshb03/New-Grad-2027) and [speedyapply](https://github.com/speedyapply/2027-SWE-College-Jobs).

## Who made this

**Mohamed Azarudeen Allabaksh**, a software engineer who moved from Chennai to New York to study computer science at Stony Brook University.

[Portfolio](https://azarkazar.github.io/mohamed-azar-portfolio/) · [LinkedIn](https://www.linkedin.com/in/mohamedallabaksh) · [GitHub](https://github.com/AzaRKazar)
