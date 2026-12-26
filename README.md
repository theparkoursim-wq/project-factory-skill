# project-factory-skill

**A Claude Code skill that turns a niche into a project factory.** Tell it "calculators for freelancers" or "games for language learners". It asks a few questions, checks what already exists, finds a gap, and builds one engine that produces many finished projects.

[**See a factory it made: five money calculators for 189 countries**](https://theparkoursim-wq.github.io/project-factory-skill/)

![USD 1,300 in Colombia buys about what USD 3,438 buys in the United States](docs/screenshot.png)

## Install

In Claude Code:

```
/plugin marketplace add theparkoursim-wq/project-factory-skill
/plugin install project-factory@project-factory-skill
```

Or copy `skills/project-factory` into `~/.claude/skills`. The scripts need Python 3.9 or later and no packages.

Then ask for what you want:

> Make me a calculator factory for people who work remotely in Latin America.

> I need five data projects for my GitHub. My background is customer support.

> Hazme una fábrica de juegos de mesa para el navegador.

## What it does

1. **Asks.** At most four questions, and only about what you have not said.
2. **Maps the niche.** 10 to 20 candidates, each with the data it needs.
3. **Checks prior art.** Searches GitHub, npm, crates.io and the web, then opens the closest three. If a good tool already exists, it tells you and drops the idea.
4. **Deals a design.** One of 12 original directions, drawn at random, so your projects do not all look like the same generated page. You can bring your own reference.
5. **Builds one, then the engine, then the rest.** Each project is a spec, not a copy.
6. **Proves it.** Every project needs a check against an outside source, over every row of its data.
7. **Checks before publishing.** Looks for secrets, personal paths, private emails, broken links and a missing license.

## The example

Purchasing power calculators already exist, and the prior-art check found several. So this version sets out to be the one you can check: it shows its arithmetic, and its data and tests are open.

The outside check paid off while building it. The exchange rate and the purchasing power rate should lead to the GDP per person that the World Bank publishes separately. For seven countries they do not. Bulgaria was off by 96%, because its 2025 exchange rate is in leva and its purchasing power rate is in euros. Those seven are left out rather than shown wrong.

The five calculators are specs in [`docs/tools.mjs`](docs/tools.mjs). The engine in [`docs/app.mjs`](docs/app.mjs) has no code specific to any of them. To add a sixth, add a spec.

## Use the scripts alone

```sh
cd skills/project-factory/scripts
python prior_art.py "bilingual call center staffing" "erlang calculator"
python deal.py --history history.json
python preflight.py ~/code/my-repo --block "Employer Name"
```

`prior_art.py` sends only your search phrases. `preflight.py` does not scan the contents of old commits, so use a dedicated secret scanner if a repository has history you are unsure about.

## Limits

- The skill guides a model. It makes good results more likely and does not guarantee them. Read what it builds.
- The prior-art scripts search by keyword. A clean search does not mean your idea is new.
- It has been tried on one factory so far, the one above. Reports from other niches are welcome.

## Design references

The 12 directions were written for this project. For references from real websites, see [Refero Styles](https://styles.refero.design), which publishes DESIGN.md files and its own way to connect an AI. None of its content is included here.

## Credits

World Bank data, CC BY 4.0. Currency codes from Unicode CLDR. Code under the MIT license. Built with Claude Code.
