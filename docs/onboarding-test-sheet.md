# React onboarding test sheet

> Observe one developer who is new to Lumen as they set it up in a React app, and record whether they finish within 15 minutes.

This test closes the open item on P0.07 in
[`docs/remediation-tracker.md`](remediation-tracker.md). Use one copy of this
sheet per participant.

## Before the session

- [ ] The participant builds React apps and has never used Lumen or seen this
      sheet.
- [ ] Their computer has Node.js 22, Corepack, Git, a code editor, and a
      browser. Installing these is not part of the timed test.
- [ ] They have an empty folder open in the editor and a terminal.
- [ ] They can share their screen, and they agree to any recording.
- [ ] You have a stopwatch.

## Read this to the participant

> Please set up Lumen in a new React app, using only the README section I am
> about to send you and any page it links to. You can search the web for
> general React, Vite, or Tailwind questions, as you would at work. Please do
> not use an AI assistant.
>
> You are finished when the app runs in your browser with a styled Lumen card
> and button, and you have switched it to the dark theme.
>
> Say what you are thinking as you go. I am testing the instructions, not you,
> so I will not help unless you are completely stuck.

Then send this link and start the stopwatch when they open it:
<https://github.com/iuixd/Lumen-AI-DS#use-lumen-in-a-product-application>

## During the session

- Stay quiet. If they ask a question, say "What would you do if I were not
  here?" and note the question.
- If they are stuck and cannot continue, help them so you can learn from the
  later steps. Mark the help in the table. The run no longer counts as a pass.
- Stop at 30 minutes, even if they have not finished.

## Session details

| Field                                 | Value |
| ------------------------------------- | ----- |
| Date                                  |       |
| Observer                              |       |
| Participant (role, not name)          |       |
| Years of React experience             |       |
| Used Tailwind CSS before? (yes or no) |       |
| Operating system                      |       |
| Node.js version                       |       |
| README commit on `main`               |       |
| Lumen versions installed              |       |

## Timeline

Write the stopwatch time when each step works, not when it starts.

| Step                                      | Time (mm:ss) | Helped? | What slowed them down |
| ----------------------------------------- | ------------ | ------- | --------------------- |
| Opened the README section                 | 00:00        |         |                       |
| Has a React and Vite app to work in       |              |         |                       |
| Lumen packages are installed              |              |         |                       |
| Tailwind and PostCSS are configured       |              |         |                       |
| Lumen styles are imported                 |              |         |                       |
| App runs in the browser                   |              |         |                       |
| Card and button appear with Lumen styling |              |         |                       |
| Dark theme works (**stop the stopwatch**) |              |         |                       |

## Problems

Add one row for each error, wrong turn, or question. Quote error messages
exactly.

| Time | README step | What happened | How they got past it |
| ---- | ----------- | ------------- | -------------------- |
|      |             |               |                      |
|      |             |               |                      |
|      |             |               |                      |
|      |             |               |                      |
|      |             |               |                      |

## Questions after the session

1. Which step was the hardest, and why?
2. Was anything missing from the instructions, or in the wrong order?
3. Did you have to guess at any point? Where?
4. How confident are you that the setup is correct, from 1 (not at all) to 5
   (completely)?

## Result

The run passes only if all three are true:

- [ ] The participant finished in 15:00 or less.
- [ ] Nobody helped them.
- [ ] The card, the button, and the dark theme all display correctly.

| Field                      | Value |
| -------------------------- | ----- |
| Total time (mm:ss)         |       |
| Result (pass or fail)      |       |
| README changes to consider |       |

**If it passes:** send this sheet to the Lumen maintainer, who records the
time in the tracker.

**If it fails:** fix the README, then repeat the test with a different person.
Someone who has already done the setup is no longer new to Lumen.
