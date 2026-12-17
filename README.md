# Three Day Jobs

A free list of US tech jobs posted in the last 72 hours, made for international students. No login, no ads.

Every hour, a GitHub Action reads public company job boards and writes one file, `jobs.json`, to the `data` branch. The website loads that file.

## What it does

- Reads boards on Greenhouse, Ashby, Lever, Workable, SmartRecruiters and Recruitee.
- Keeps tech roles in the US that were posted in the last 72 hours.
- Finds the field, languages, tools, state, experience and pay named in each posting.
- Marks visa wording: citizenship, green card, clearance, export rules and sponsorship.

Companies that sell training or placement to students are left out. If one slips through, please open an issue.

The labels come from fixed word rules. They can be wrong, so always read the posting. Nothing here is legal advice.

## Run it yourself

It needs Python 3.10 or newer and no extra packages.

```
python build_jobs.py
```

## Files

| File | What it holds |
|---|---|
| `build_jobs.py` | Title, visa, skill and location rules |
| `boards.py` | Readers for each job board |
| `boards.csv` | Company boards to read |
| `companies.csv` | Industry and size of each company, set by hand as estimates |

Many company boards were found through public lists by [SimplifyJobs](https://github.com/SimplifyJobs/New-Grad-Positions), [vanshb03](https://github.com/vanshb03/New-Grad-2027) and [speedyapply](https://github.com/speedyapply/2027-SWE-College-Jobs).

Made by [Mohamed Azarudeen Allabaksh](https://azarkazar.github.io/mohamed-azar-portfolio/).
