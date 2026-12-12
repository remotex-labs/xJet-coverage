---
layout: home
title: 'xJet-coverage'
titleTemplate: 'Code coverage for xJet on any engine'
hero:
  name: 'xJet-coverage'
  text: 'Coverage that runs wherever your tests run'
  tagline: Counters built into your TypeScript count statements, functions, and branches in workers, browsers, and remote runners, with Jest's reports and thresholds.
  actions:
    - theme: brand
      text: Get Started
      link: /guide
    - theme: alt
      text: How It Works
      link: /how-it-works
    - theme: alt
      text: View on GitHub
      link: https://github.com/remotex-labs/xJet-coverage
  image:
    src: /logo.png
    alt: 'xJet-coverage logo'
features:
  - icon: 🌍
    title: Any engine
    details: The counters are plain JavaScript on globalThis, so coverage needs no inspector, no V8, and nothing on the runner.
  - icon: ⚡
    title: Fast native parser
    details: Sources are parsed with oxc, and counters are added as text, so lines never move and error locations stay exact.
  - icon: 📊
    title: Jest's reports
    details: text, lcov with its HTML report, json, clover, cobertura, teamcity, and more, under the file names Jest uses.
  - icon: 🎯
    title: Thresholds
    details: Global, per folder, per file, and per glob minimums, as percentages or uncovered counts, with Jest's messages.
  - icon: 🧩
    title: Optional for xJet
    details: Install it next to xJet only in projects that collect coverage; the rest never download its native binary.
  - icon: 🔌
    title: Works without xJet
    details: A bundler plugin, a collector, and the reporters, for any tool that builds code and runs it, from a script to a browser suite.
    link: /standalone
    linkText: Use it without xJet
---
