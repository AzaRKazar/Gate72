# Gate 72

**US tech jobs posted in the last 72 hours, for international students.** Free, with no login and no ads.

### [Open the website](https://gate72.framer.website)

[![The Gate 72 home page: the headline "New tech jobs. Visa rules first." above an airport departures board of jobs](docs/home.png)](https://gate72.framer.website)

## See how it works

[![A 29-second demo: a job posting that ends with "US citizens only", then a search on Gate 72, the visa stamp and the age of a job, and the company's own site](docs/demo.gif)](docs/demo.mp4)

[Watch it with sound](docs/demo.mp4) (29 seconds). The first posting and the company form are drawn examples. The jobs were on the site on December 18, 2026.

## Why it exists

| You vs. the job market | You were never alone | Gate 72 |
| --- | --- | --- |
| ![One torn boarding pass facing a crowd of "US citizens only" stamps](docs/you-vs-the-job-market.jpg) | ![Boarding passes from Chennai, Lagos, Hanoi, Dhaka, São Paulo and Kathmandu arriving beside one that says You](docs/you-were-never-alone.jpg) | ![A Gate 72 job card with a "Mentions sponsorship" stamp](docs/gate-72.jpg) |

International students can lose hours on jobs they can't take. The visa rule may sit near the end of a long posting, and the posting may be weeks old by the time you find it.

This site shows only new jobs and puts the visa wording on the front of each one.

### Why an airport?

Every international student’s life in the US starts with a flight. Looking for a job later feels a lot like that airport: every job closes like a gate, and some are closed to you because of your passport. So the site works like a departures board. The **72** is the number of hours a job stays on it.

## What you can do on it

- **Pick an industry:** healthcare, manufacturing, logistics, energy, finance, games, government and more.
- **Search and filter** by job type, language, tools, state, experience, pay, company size and visa wording.
- **Read the stamp** on each job: citizens only, citizen or green card, clearance, export rules, may not sponsor, mentions sponsorship, no limit found, or not checked yet.
- **See how new it is.** Each card shows the hours since the job was posted. After 72 hours it leaves.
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

1. A GitHub Action updates the list, waits 30 minutes, then starts the next update. If that chain stops, a timer at 7 and 37 minutes past the hour starts it again.
2. `build_jobs.py` reads about 2,600 company boards on Greenhouse, Ashby, Lever, Workable, SmartRecruiters and Recruitee, plus the career sites of about 115 large companies such as Amazon, Google, Goldman Sachs and Dell. Jobs from those sites are marked because applying there may need an account. It follows each large site’s `robots.txt` and leaves out companies that ask it to slow down.
3. It keeps tech roles in the US from the last 72 hours, then labels each one with fixed word rules. No AI model is used.
4. The result replaces [`jobs.json`](https://raw.githubusercontent.com/AzaRKazar/three-day-jobs/data/jobs.json) on the `data` branch, and the website loads that file.

If GitHub doesn’t answer, the website loads a copy of the same file from jsDelivr.

There is no server and no database.

## What's in here

| Path | What it holds |
|---|---|
| `build_jobs.py` | Rules for titles, places, skills and visa wording |
| `boards.py` | Readers for each type of job board |
| `boards.csv` | The company boards to read |
| `big.py`, `big.csv` | Reader and list for the career sites of large companies |
| `companies.csv` | Industry and size of about 1,900 companies. These are estimates |
| `industry.py` | Reads the industry from a company's name when `companies.csv` doesn't have it |
| `.github/workflows/jobs.yml` | The timer that runs it |
| `site/` | The website's code components |

### The website code

The page layout lives in Framer. The moving parts are React components written in TypeScript:

| File | What it does |
|---|---|
| `site/JobBoard.tsx` | Job list, search, filters, saved jobs |
| `site/FlipBoard.tsx` | Departures board at the top |
| `site/WhyAirport.tsx` | How to read a card, and the story behind the airport |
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
