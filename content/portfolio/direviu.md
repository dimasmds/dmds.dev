---
title: Direviu
summary: The autograder I designed and built at Dicoding. It has graded more than 150,000 student submissions, most of them within an hour.
order: 2
role: Direviu reviews the homework
tagline: The autograder I designed and built.
figure: 150,000+ | submissions graded
next: monolith | The codebase that sends Direviu its work.
---

# Direviu grades homework while the student is still curious

On Dicoding you finish a course by building something, and someone has to review it. I started Direviu in 2023, short for “direct review”, so that the answer comes in minutes and reviewers keep their time for the work that needs a person.

```figures
150,000+ | submissions graded since 2023
99 of 100 | answered within an hour in 2026
30 | courses use it
```

```autograder
```

## Almost half of all reviews now

Part of all submissions at Dicoding that Direviu reviewed.

```bars
2024 | 12
2025 | 17
2026 | 45
```

In 2026 a student waited about 15 minutes for Direviu. For the same assignments a human review took about an hour and a half, though people also get the harder cases.

## Decisions behind it

```points
A grader can be written in any language | The only agreement is a file. A grader reads the student’s project and writes report.json. What happens in between is up to whoever builds it.
One submission at a time | Each runner takes one submission from the queue, first in, first out. That keeps a runner simple, and adding more runners makes everything faster.
Light and heavy work wait in different queues | Checking a small web page and building an Android app need very different machines, so each goes to runners that can handle it.
Two kinds of failure | If the network fails, the submission is tried again every hour. If the grader itself gives no answer, trying again won’t help, so it goes straight to a human reviewer.
```

> I wrote most of the runner and the publisher; graders and the dashboard are work I share with colleagues. Numbers are rounded, as of December 2026.
