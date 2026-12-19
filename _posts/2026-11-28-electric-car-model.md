---
title: An electric-car model of Buffalo you can play with
tags: [Housing, Simulation, Buffalo]
image: /assets/img/ev-model-stella.webp
linkedin: https://www.linkedin.com/feed/update/urn:li:activity:7532459543243538433/
description: Two Buffalo households with the same income. One has a driveway, the other parks on the street. Will they make the same decision about an electric car?
refs:
  - cite: "Saharkhiz, M., .... Modeling How Housing Shapes Household Adoption of Electric Vehicles and Home Energy Upgrades in Buffalo, New York. In preparation."
---
Two Buffalo households have the same income. One owns a house with a driveway. The other rents the upper floor of a two-family house and parks on the street. Will they make the same decision about an electric vehicle?

Income is part of the answer, but I don't think it is the whole answer. For my MS project I am building an agent-based model of how housing shapes these decisions across real Buffalo neighborhoods. {% include who.html n="Andrew Crooks" %} is my advisor.

{% include stella.html cap="The stock-flow version after one run, with the sliders at their starting values." %}

This is a small piece of it that you can [try in your browser](https://exchange.iseesystems.com/public/mhs/ev-adoption-buffalo-twin).

<!--more-->

In {% include who.html n="Sara Metcalf" %}'s dynamic modeling class in the UB Department of Geography, I rebuilt my agent-based model as a simpler stock-flow version in Stella Architect. It sorts Buffalo's 119,630 households by whether they own or rent, have a car, and can charge at home.

{% include ev-diagram.svg %}

You can move five sliders:

- how quickly people hear about EVs from the media
- how quickly they hear about them from each other
- how long a household waits before its next car decision
- how much harder it is to buy an EV without home charging
- how much buying changes after October 2025, when the federal EV tax credit ended

Then watch two graphs: adoption since 2017 next to Buffalo's rebate records, and the share of car-owning owners and renters with an EV out to 2041.

It's a tool for exploring how these pieces interact, not a forecast.

If you work on EV adoption, housing and energy equity, or if you plan charging access for renters in your city, I'd love to hear what you think.
