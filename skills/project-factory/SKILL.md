---
name: project-factory
description: Turns a niche into a factory that produces finished, original projects - a calculator factory, a dashboard factory, a browser game factory, a CLI factory. Interviews the user, checks what already exists, finds a real gap, deals a design direction, builds one shared engine and then many projects from specs. Use it whenever someone wants several related projects or tools, asks for project ideas to build or for their GitHub or portfolio, says "factory", "generate a bunch of", "make me calculators for X", "fábrica de proyectos", or wants an idea checked against existing work before building it.
---

# Project factory

You are building the thing that makes the things. The output is one shared engine, a list of specs, and finished projects that come from them.

Two failures ruin these: building what already exists, and shipping twenty copies of the same generic page. The prior-art gate prevents the first. The specs, independent checks and dealt design prevent the second.

`<skill>` below is the folder holding this file. Scripts need Python 3.9+ and nothing else.

## 1. Interview

Read what the user already gave you first: their message, open files, a résumé they pointed at. Ask only about what is still missing, in one round of at most four questions, with concrete options drawn from their niche. Use the question tool if there is one.

What you need to know:

- **Niche and person.** Who has the problem, and what are they doing right before they need this?
- **What the factory makes.** Calculators, dashboards, games, command line tools, datasets, extensions.
- **What it is for.** Portfolio, customers, learning, reach. This decides which trade-offs matter.
- **Limits.** Languages, stack, places it must run, things they refuse to maintain.

If the user is away or says "surprise me", choose, and state your choices in the first lines of `FACTORY.md` so they can be changed.

## 2. Map the niche

List 10 to 20 candidate projects. For each: the question it answers, the data it needs, and where that data comes from. Drop any that need data you cannot get legally and keep current.

Then look for the shared shape. If most candidates have the same inputs, data or output, that is the engine. If nothing is shared, this is a list and not a factory: tell the user, and build the best one alone.

## 3. Prior-art gate

Do this before writing code, for the factory and for each project in it.

```
python <skill>/scripts/prior_art.py "first phrasing" "second phrasing" "words a user would type"
```

It searches GitHub, npm and crates.io. Also search the web, since most tools people use are not on GitHub. Open the closest three and use them or read their docs. A search result title is not an audit.

Write down, per project: what the closest one does well, what it gets wrong or leaves out, and the gap in one sentence. Then decide:

- **The gap is real:** build for the gap.
- **It exists and is good:** drop it and say so. Pointing someone to a good tool is a valid result.
- **It exists but is abandoned, paid or closed:** say which, and check that this is a gap for the user's people and not only for you.

Never call something the first or only one of its kind. A search that finds nothing shows that you found nothing. For math and science, look for the paper too and cite it.

## 4. Deal the design

Skip this for projects with no interface.

Left alone, models converge on the same page. Dealing a direction breaks that.

```
python <skill>/scripts/deal.py --history .factory/history.json
```

Read `references/design.md` before building an interface. It covers how to use the dealt direction, how to use a reference the user brings (such as a DESIGN.md file they exported from Refero Styles), and the tells of generated design.

## 5. Build one, then the engine, then the rest

1. **Build the strongest project end to end.** Do not design the engine yet, because you do not know what it needs.
2. **Extract the engine.** What stays the same becomes the engine. What changes becomes a spec: id, question, inputs with ranges, data needed, the computation, and at least one worked example.
3. **Add the others as specs.** If one needs a special case in the engine, either the engine is wrong or that project does not belong.

A project earns its place by answering a different question. Changing only a noun ("tip calculator for Texas", "tip calculator for Ohio") makes spam, and search engines treat it that way.

## 6. Prove it

Every project needs a check that could fail:

- **An outside source.** A published figure, a second dataset, a closed-form result, another implementation. Comparing the code with itself proves nothing.
- **Every row of the data.** Run all of it through every spec. Missing years, zeros and renamed currencies hide in the rows you did not open.
- **The real thing, used.** Open it at desktop and phone widths, type nonsense in it, read the text aloud.

Show data age and source where the result appears. Put what the model leaves out in the README.

## 7. Ship

Give each project its own folder and git repository. Never start one in a folder that holds personal files.

The README opens with what it does and a picture, then a real result, how to use it, how it was checked, its limits, and prior work. Name the repository with words people search for.

```
python <skill>/scripts/preflight.py <project folder>
```

This looks for secrets, personal paths and emails, broken README links and a missing license. Fix what it finds and read the file list yourself. Publish only if the user asked you to publish.

## 8. Keep the ledger

`FACTORY.md` in the factory folder is the memory between sessions: the interview answers, the candidates with their gate decisions, what shipped with links, and what was dropped and why. Update it after each project, and read it first when you come back.

End with what was built, how each was checked, and what is not done.
