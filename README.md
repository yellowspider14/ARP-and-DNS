# ARP & DNS Spoofing — Interactive Visual Guide

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)

An interactive, step-by-step visual guide that teaches how **ARP** and **DNS** work, how **ARP & DNS spoofing attacks** happen, and how modern defenses stop them — complete with animated SVG packet flows and a built-in quiz.

Built by **[yellowspider14](https://github.com/yellowspider14)**.

---

## Interactive Modules

1. **How ARP Works** — Follow Alice's ARP table lookup, broadcast request, and reply step by step.
2. **ARP Spoofing** — Watch a man-in-the-middle attack unfold and toggle **Switch Protection (DAI)** and **HTTPS** to see how defenses block or protect traffic.
3. **How DNS Works** — Trace name resolution between a browser, DNS server, and destination web server.
4. **DNS Spoofing** — See how forged DNS replies redirect users to phishing sites, then test **DNSSEC** and **HTTPS Certificate Validation**.
5. **Stay Safe & Quiz** — Practical defense tips plus a **4-question interactive knowledge check**.

---

## Features

- Step-by-step navigation with **Back**, **Next Step**, **Restart**, and **Auto Play** controls
- Keyboard arrow-key navigation (`→` / `←`)
- Animated SVG network topology showing packets, links, and live state
- Live **Address Notebooks (ARP / DNS tables)** updated at every step
- Interactive **defense toggles** (`Switch Protection`, `HTTPS`, `DNSSEC`, `HTTPS Certificate Check`)
- Zero build step or external dependencies — pure HTML, CSS, and vanilla JavaScript

---

## Running Locally

```bash
git clone https://github.com/yellowspider14/ARP-and-DNS.git
cd ARP-and-DNS
```

Open `index.html` directly in any modern web browser.

---

## Project Structure

```text
ARP-and-DNS/
├── index.html   # Layout, tabs, defense toggles, SVG stage, quiz section
├── styles.css   # Responsive styling and animations
├── app.js       # Topologies, step-by-step lesson data, animation & quiz logic
└── README.md
```

---

> [!NOTE]
> Built for **cybersecurity education and awareness**. Pairs well with [spiderspoofer](https://github.com/yellowspider14/spiderspoofer) for hands-on lab experimentation in authorized environments.
