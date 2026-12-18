(() => {
  "use strict";

  // 1. Two Clean Topologies (viewBox: 1000 x 480)
  const ARP_TOPOLOGY = {
    nodes: {
      alice: { id: "alice", name: "Alice (Laptop)", sub: "192.168.1.10 (AA:01)", x: 165, y: 105, w: 224, h: 96, kind: "host", color: "#38bdf8" },
      bob: { id: "bob", name: "Bob (Laptop)", sub: "192.168.1.20 (BB:02)", x: 165, y: 375, w: 224, h: 96, kind: "host", color: "#34d399" },
      switch: { id: "switch", name: "Network Switch", sub: "Connects all devices", x: 500, y: 240, w: 204, h: 92, kind: "switch", color: "#38bdf8" },
      router: { id: "router", name: "Router (Gateway)", sub: "192.168.1.1 (GG:99)", x: 835, y: 105, w: 224, h: 96, kind: "router", color: "#fbbf24" },
      hacker: { id: "hacker", name: "Mallory (Hacker)", sub: "192.168.1.99 (EE:66)", x: 835, y: 375, w: 224, h: 96, kind: "attacker", color: "#f87171" },
    },
    links: [
      ["alice", "switch"],
      ["bob", "switch"],
      ["router", "switch"],
      ["hacker", "switch"],
    ],
  };

  const DNS_TOPOLOGY = {
    nodes: {
      alice: { id: "alice", name: "Alice (Browser)", sub: "192.168.1.10", x: 155, y: 240, w: 220, h: 96, kind: "host", color: "#38bdf8" },
      dns: { id: "dns", name: "Real DNS Server", sub: "8.8.8.8 (Phonebook)", x: 500, y: 105, w: 230, h: 96, kind: "switch", color: "#38bdf8" },
      hacker: { id: "hacker", name: "Mallory (Hacker)", sub: "6.6.6.6 (Fake DNS)", x: 500, y: 375, w: 230, h: 96, kind: "attacker", color: "#f87171" },
      realSite: { id: "realSite", name: "Real bank.com", sub: "93.184.216.34", x: 845, y: 105, w: 220, h: 96, kind: "host", color: "#34d399" },
      fakeSite: { id: "fakeSite", name: "Fake bank.com", sub: "6.6.6.6 (Phishing)", x: 845, y: 375, w: 220, h: 96, kind: "attacker", color: "#f87171" },
    },
    links: [
      ["alice", "dns"],
      ["alice", "hacker"],
      ["alice", "realSite"],
      ["alice", "fakeSite"],
      ["hacker", "fakeSite"],
    ],
  };

  // 2. App State
  const state = {
    mode: "arp", // 'arp' | 'spoof' | 'dns' | 'dns_spoof' | 'safe'
    step: 0,
    playing: false,
    guardOn: false,
    httpsOn: false,
    dnssecOn: false,
    certOn: false,
    rafId: null,
    timerId: null,
    quizAnswers: {},
  };

  function isDnsMode() {
    return state.mode === "dns" || state.mode === "dns_spoof";
  }

  function isAttackMode() {
    return state.mode === "spoof" || state.mode === "dns_spoof";
  }

  function getTopology() {
    return isDnsMode() ? DNS_TOPOLOGY : ARP_TOPOLOGY;
  }

  // 3. Step-by-Step Lessons
  function getSteps() {
    if (state.mode === "arp") return buildArpSteps();
    if (state.mode === "spoof") return buildSpoofSteps(state.guardOn, state.httpsOn);
    if (state.mode === "dns") return buildDnsSteps();
    return buildDnsSpoofSteps(state.dnssecOn, state.certOn);
  }

  function buildArpSteps() {
    return [
      {
        tab: "1. Check Notebook",
        title: "Alice wants to message Bob, but doesn't know his MAC",
        desc: "Alice knows Bob's IP address (192.168.1.20), like a house address. She checks her ARP Table (Address Notebook) for Bob's MAC ID — it is empty!",
        msg: { tone: "blue", from: "Alice (192.168.1.10)", to: "Bob (192.168.1.20)", text: "Notebook check: MAC for 192.168.1.20 is UNKNOWN." },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [] },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: { alice: { text: "DON'T KNOW MAC", color: "#fbbf24" } },
        packets: [],
      },
      {
        tab: "2. Ask Switch",
        title: "Alice sends an ARP Request to the Switch",
        desc: "Because Alice doesn't know Bob's MAC, she creates an ARP Request asking: 'Who has 192.168.1.20? Tell Alice (AA:01).' First, it goes to the Switch.",
        msg: { tone: "blue", from: "Alice (AA:01)", to: "EVERYONE (Broadcast)", text: "Who has 192.168.1.20? Tell AA:01" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [] },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: { alice: { text: "ASKING EVERYONE", color: "#38bdf8" } },
        packets: [{ path: ["alice", "switch"], label: "Who is .20?", color: "#38bdf8", link: "blue" }],
      },
      {
        tab: "3. Shout to All",
        title: "The Switch sends Alice's question to EVERY device",
        desc: "Since the request is for EVERYONE (Broadcast), the Switch copies and sends it out to Bob, the Router, and Mallory.",
        msg: { tone: "blue", from: "Switch (Broadcast)", to: "Bob, Router, Mallory", text: "Who has 192.168.1.20? Tell AA:01" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [] },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: { switch: { text: "FLOODING TO ALL", color: "#38bdf8" } },
        ripple: { node: "switch", color: "#38bdf8" },
        packets: [
          { path: ["switch", "bob"], label: "Who is .20?", color: "#38bdf8", link: "blue" },
          { path: ["switch", "router"], label: "Who is .20?", color: "#38bdf8", link: "blue" },
          { path: ["switch", "hacker"], label: "Who is .20?", color: "#38bdf8", link: "blue" },
        ],
      },
      {
        tab: "4. Bob Matches",
        title: "Others ignore it — only Bob says 'That's me!'",
        desc: "Router (.1) and Mallory (.99) check the IP and ignore it. Bob (.20) matches his IP! He saves Alice's MAC (AA:01) in his notebook.",
        msg: { tone: "green", from: "Bob (192.168.1.20)", to: "Alice (192.168.1.10)", text: "That's me! Writing down Alice = AA:01." },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [] },
          { title: "Bob (192.168.1.20)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "new" }] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: {
          bob: { text: "THAT'S ME! (BB:02)", color: "#34d399" },
          router: { text: "NOT ME (IGNORED)", color: "#64748b" },
          hacker: { text: "NOT ME (IGNORED)", color: "#64748b" },
        },
        packets: [],
      },
      {
        tab: "5. Bob Replies",
        title: "Bob sends an ARP Reply privately back to Alice",
        desc: "Bob sends a direct reply (Unicast) straight to Alice: 'Hi Alice, I have 192.168.1.20 and my MAC ID is BB:02.'",
        msg: { tone: "green", from: "Bob (BB:02)", to: "Alice (AA:01)", text: "I am 192.168.1.20 -> MAC BB:02" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [] },
          { title: "Bob (192.168.1.20)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: { bob: { text: "REPLYING TO ALICE", color: "#34d399" } },
        packets: [{ path: ["bob", "switch", "alice"], label: "I'm BB:02", color: "#34d399", link: "green" }],
      },
      {
        tab: "6. Save & Send",
        title: "Alice saves BB:02 and sends her message directly!",
        desc: "Alice writes 192.168.1.20 -> BB:02 in her ARP Table. Now she sends 'Hi Bob!' straight to Bob without bothering anyone else!",
        msg: { tone: "amber", from: "Alice (AA:01)", to: "Bob (BB:02)", text: "Hi Bob! (Sent directly!)" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: [{ k: "192.168.1.20", v: "BB:02", tag: "new" }] },
          { title: "Bob (192.168.1.20)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
          { title: "Router (192.168.1.1)", rows: [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }] },
        ],
        badges: {
          alice: { text: "SAVED BOB!", color: "#34d399" },
          bob: { text: "GOT MESSAGE!", color: "#fbbf24" },
        },
        packets: [{ path: ["alice", "switch", "bob"], label: "Hi Bob!", color: "#fbbf24", link: "amber" }],
      },
    ];
  }

  function buildSpoofSteps(guardOn, httpsOn) {
    const cleanAlice = [{ k: "192.168.1.1", v: "GG:99", tag: "ok" }];
    const cleanRouter = [{ k: "192.168.1.10", v: "AA:01", tag: "ok" }];
    const fakeAlice = guardOn ? cleanAlice : [{ k: "192.168.1.1", v: "EE:66", tag: "fake" }];
    const fakeRouter = guardOn ? cleanRouter : [{ k: "192.168.1.10", v: "EE:66", tag: "fake" }];

    return [
      {
        tab: "1. Normal Path",
        title: "Before the attack: Traffic flows safely",
        desc: "Alice's notebook maps Router (192.168.1.1) -> GG:99, and Router maps Alice -> AA:01. Messages travel directly between them.",
        msg: { tone: "green", from: "Alice (AA:01)", to: "Router (GG:99)", text: "Normal internet traffic" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: cleanAlice },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: cleanRouter },
        ],
        badges: { alice: { text: "SAFE", color: "#34d399" }, router: { text: "SAFE", color: "#34d399" } },
        packets: [{ path: ["alice", "switch", "router"], label: "Normal", color: "#34d399", link: "green" }],
      },
      {
        tab: "2. Trick Alice",
        title: guardOn
          ? "Switch Protection blocks the fake message to Alice!"
          : "Hacker lies to Alice: 'I am the Router!'",
        desc: guardOn
          ? "Mallory sends a fake ARP reply claiming to be the Router. Switch Protection checks its trusted list, catches the lie, and DROPS it!"
          : "ARP has NO password check — devices trust any reply! Mallory tells Alice: 'I am Router 192.168.1.1, my MAC is EE:66.' Alice replaces GG:99 with EE:66!",
        msg: { tone: "red", from: "Mallory (EE:66)", to: "Alice (AA:01)", text: "LIE: Router 192.168.1.1 is at EE:66!" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: fakeAlice, poisoned: !guardOn },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: cleanRouter },
        ],
        poisoned: guardOn ? [] : ["alice"],
        ripple: { node: guardOn ? "switch" : "alice", color: guardOn ? "#34d399" : "#f87171" },
        badges: guardOn
          ? { switch: { text: "BLOCKED FAKE!", color: "#34d399" }, alice: { text: "STILL SAFE", color: "#34d399" } }
          : { alice: { text: "POISONED!", color: "#f87171" }, hacker: { text: "LYING TO ALICE", color: "#f87171" } },
        packets: guardOn
          ? [{ path: ["hacker", "switch"], label: "BLOCKED", color: "#f87171", link: "red", blocked: true }]
          : [{ path: ["hacker", "switch", "alice"], label: "Fake ARP", color: "#f87171", link: "red" }],
      },
      {
        tab: "3. Trick Router",
        title: guardOn
          ? "Switch Protection blocks the fake message to Router too!"
          : "Hacker also lies to the Router: 'I am Alice!'",
        desc: guardOn
          ? "Mallory tries to poison the Router next, and Switch Protection blocks that too. Both notebooks stay safe!"
          : "Mallory sends a second lie to the Router: 'I am Alice 192.168.1.10, my MAC is EE:66.' Now BOTH victims think Mallory is the other device!",
        msg: { tone: "red", from: "Mallory (EE:66)", to: "Router (GG:99)", text: "LIE: Alice 192.168.1.10 is at EE:66!" },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: fakeAlice, poisoned: !guardOn },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: fakeRouter, poisoned: !guardOn },
        ],
        poisoned: guardOn ? [] : ["alice", "router"],
        ripple: { node: guardOn ? "switch" : "router", color: guardOn ? "#34d399" : "#f87171" },
        badges: guardOn
          ? { switch: { text: "BLOCKED FAKE!", color: "#34d399" }, router: { text: "STILL SAFE", color: "#34d399" } }
          : { alice: { text: "POISONED!", color: "#f87171" }, router: { text: "POISONED!", color: "#f87171" }, hacker: { text: "IN THE MIDDLE", color: "#f87171" } },
        packets: guardOn
          ? [{ path: ["hacker", "switch"], label: "BLOCKED", color: "#f87171", link: "red", blocked: true }]
          : [{ path: ["hacker", "switch", "router"], label: "Fake ARP", color: "#f87171", link: "red" }],
      },
      {
        tab: "4. Hijack Data",
        title: guardOn
          ? "Alice's password goes safely to the real Router"
          : httpsOn
          ? "Hacker catches the packet — but HTTPS locks it!"
          : "Alice's password goes straight to the Hacker!",
        desc: guardOn
          ? "Because Alice's notebook wasn't poisoned, her login packet goes straight to the real Router (GG:99)."
          : httpsOn
          ? "Alice's laptop sends her login to Mallory's MAC (EE:66). Mallory intercepts it, BUT HTTPS turns it into unreadable scrambled text!"
          : "Alice logs into a website. Her laptop checks her poisoned notebook and sends her password straight to Mallory (EE:66)!",
        msg: {
          tone: guardOn || httpsOn ? "green" : "red",
          from: "Alice (AA:01)",
          to: guardOn ? "Real Router (GG:99)" : "Mallory (EE:66)!",
          text: httpsOn ? "Locked: x9#kQ2$mP8... (Unreadable)" : "Password: mySecret123 (STOLEN!)",
        },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: fakeAlice, poisoned: !guardOn },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: fakeRouter, poisoned: !guardOn },
        ],
        poisoned: guardOn ? [] : ["alice", "router"],
        badges: guardOn
          ? { router: { text: "SAFE DELIVERY", color: "#34d399" } }
          : {
              alice: { text: "POISONED!", color: "#f87171" },
              router: { text: "POISONED!", color: "#f87171" },
              hacker: { text: httpsOn ? "CAN'T READ IT!" : "STOLE PASSWORD!", color: httpsOn ? "#34d399" : "#f87171" },
            },
        packets: guardOn
          ? [{ path: ["alice", "switch", "router"], label: httpsOn ? "Locked" : "Login", color: "#34d399", link: "green" }]
          : [{ path: ["alice", "switch", "hacker"], label: httpsOn ? "Locked" : "Password!", color: "#f87171", link: "red" }],
      },
      {
        tab: "5. Forward to Router",
        title: guardOn
          ? "Router handles Alice's request normally"
          : "Hacker quietly passes the message to the Router",
        desc: guardOn
          ? "Everything works normally with zero snooping."
          : "So Alice doesn't lose internet and notice the attack, Mallory forwards Alice's packet onward to the real Router (GG:99).",
        msg: {
          tone: guardOn ? "green" : "amber",
          from: guardOn ? "Router (GG:99)" : "Mallory (EE:66)",
          to: guardOn ? "Internet" : "Real Router (GG:99)",
          text: guardOn ? "Processing Alice's safe request" : "Quietly forwarding to Router...",
        },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: fakeAlice, poisoned: !guardOn },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: fakeRouter, poisoned: !guardOn },
        ],
        poisoned: guardOn ? [] : ["alice", "router"],
        badges: guardOn
          ? { router: { text: "SAFE", color: "#34d399" } }
          : { alice: { text: "UNAWARE", color: "#fbbf24" }, hacker: { text: "RELAYING", color: "#fbbf24" } },
        packets: guardOn
          ? []
          : [{ path: ["hacker", "switch", "router"], label: "Forward", color: "#fbbf24", link: "amber" }],
      },
      {
        tab: "6. Return Reply",
        title: guardOn
          ? "Reply returns safely to Alice — Attack Failed!"
          : "Router's reply ALSO goes through the Hacker!",
        desc: guardOn
          ? "The Router replies directly to Alice. Switch Protection stopped the entire attack!"
          : "Because the Router's notebook is also poisoned, its reply goes to Mallory first, who then passes it to Alice. This is a full Man-in-the-Middle attack!",
        msg: {
          tone: guardOn ? "green" : "red",
          from: "Router (GG:99)",
          to: guardOn ? "Alice (AA:01)" : "Mallory (EE:66) -> Alice",
          text: guardOn ? "Direct safe reply!" : "All 2-way traffic passes through Mallory!",
        },
        notebooks: [
          { title: "Alice (192.168.1.10)", rows: fakeAlice, poisoned: !guardOn },
          { title: "Bob (192.168.1.20)", rows: [] },
          { title: "Router (192.168.1.1)", rows: fakeRouter, poisoned: !guardOn },
        ],
        poisoned: guardOn ? [] : ["alice", "router"],
        badges: guardOn
          ? { alice: { text: "PROTECTED", color: "#34d399" } }
          : { alice: { text: "SPYING ACTIVE", color: "#f87171" }, hacker: { text: "FULL MITM!", color: "#f87171" } },
        packets: guardOn
          ? [{ path: ["router", "switch", "alice"], label: "Safe Reply", color: "#34d399", link: "green" }]
          : [{ path: ["router", "switch", "hacker", "switch", "alice"], label: "MitM Reply", color: "#f87171", link: "red" }],
      },
    ];
  }

  function buildDnsSteps() {
    const dnsRecords = [{ k: "bank.com", v: "93.184.216.34", tag: "ok" }];
    return [
      {
        tab: "1. Type Website",
        title: "Alice types bank.com — her browser needs the IP number",
        desc: "Humans remember names like bank.com, but computers connect using IP numbers. Alice checks her local DNS Cache — it is empty!",
        msg: { tone: "blue", from: "Alice (Browser)", to: "Local DNS Cache", text: "What is the IP for bank.com? (Not found)" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Typed", v: "bank.com", tag: "ok" }] },
        ],
        badges: { alice: { text: "CACHE EMPTY", color: "#fbbf24" } },
        packets: [],
      },
      {
        tab: "2. Ask DNS",
        title: "Alice asks the DNS Server: 'Where is bank.com?'",
        desc: "Alice sends a DNS Query to the DNS Server (8.8.8.8), which works like the internet's giant phonebook.",
        msg: { tone: "blue", from: "Alice (192.168.1.10)", to: "DNS Server (8.8.8.8)", text: "DNS Query: What is the IP of bank.com?" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Looking up", v: "bank.com...", tag: "ok" }] },
        ],
        badges: { alice: { text: "ASKING DNS", color: "#38bdf8" } },
        packets: [{ path: ["alice", "dns"], label: "bank.com?", color: "#38bdf8", link: "blue" }],
      },
      {
        tab: "3. DNS Looks Up",
        title: "DNS Server finds bank.com in its phonebook",
        desc: "The DNS Server looks up bank.com and finds its real server IP address: 93.184.216.34.",
        msg: { tone: "green", from: "DNS Server (8.8.8.8)", to: "Internal Phonebook", text: "Found it! bank.com = 93.184.216.34" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [] },
          { title: "Real DNS Server (8.8.8.8)", rows: [{ k: "bank.com", v: "93.184.216.34", tag: "new" }] },
          { title: "Browser Address Bar", rows: [{ k: "Waiting", v: "bank.com", tag: "ok" }] },
        ],
        badges: { dns: { text: "FOUND: 93.184.216.34", color: "#34d399" } },
        packets: [],
      },
      {
        tab: "4. DNS Replies",
        title: "DNS Server sends the IP back to Alice",
        desc: "The DNS Server replies: 'bank.com is at 93.184.216.34.' Alice saves this in her DNS Cache so she won't need to ask again soon.",
        msg: { tone: "green", from: "DNS Server (8.8.8.8)", to: "Alice (192.168.1.10)", text: "DNS Reply: bank.com -> 93.184.216.34" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [{ k: "bank.com", v: "93.184.216.34", tag: "new" }] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Resolved", v: "93.184.216.34", tag: "new" }] },
        ],
        badges: { alice: { text: "SAVED IP!", color: "#34d399" } },
        packets: [{ path: ["dns", "alice"], label: "93.184.216.34", color: "#34d399", link: "green" }],
      },
      {
        tab: "5. Visit Real Site",
        title: "Alice connects straight to the real bank.com!",
        desc: "Now her browser opens a connection to 93.184.216.34 and loads the real bank website safely!",
        msg: { tone: "amber", from: "Alice (Browser)", to: "Real bank.com (93.184.216.34)", text: "GET /login (Connected to real bank!)" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [{ k: "bank.com", v: "93.184.216.34", tag: "ok" }] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Connected", v: "Real bank.com", tag: "new" }] },
        ],
        badges: {
          alice: { text: "CONNECTED!", color: "#34d399" },
          realSite: { text: "REAL BANK!", color: "#34d399" },
        },
        packets: [{ path: ["alice", "realSite"], label: "Open Site", color: "#fbbf24", link: "amber" }],
      },
    ];
  }

  function buildDnsSpoofSteps(dnssecOn, certOn) {
    const dnsRecords = [{ k: "bank.com", v: "93.184.216.34", tag: "ok" }];
    const savedAlice = dnssecOn
      ? [{ k: "bank.com", v: "93.184.216.34", tag: "new" }]
      : [{ k: "bank.com", v: "6.6.6.6", tag: "fake" }];

    return [
      {
        tab: "1. Type Website",
        title: "Alice types bank.com in her browser",
        desc: "Alice wants to log into her bank. Her DNS Cache is empty, so her browser prepares to look up bank.com.",
        msg: { tone: "blue", from: "Alice (Browser)", to: "Local DNS Cache", text: "Need IP for bank.com..." },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Typed", v: "bank.com", tag: "ok" }] },
        ],
        badges: { alice: { text: "LOOKING UP", color: "#38bdf8" } },
        packets: [],
      },
      {
        tab: "2. Ask DNS",
        title: "Alice sends a DNS Question to 8.8.8.8",
        desc: "Alice asks the real DNS Server: 'What is the IP address for bank.com?' Meanwhile, hacker Mallory is listening!",
        msg: { tone: "blue", from: "Alice (192.168.1.10)", to: "Real DNS Server (8.8.8.8)", text: "DNS Query: What is the IP of bank.com?" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: [] },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Waiting", v: "bank.com...", tag: "ok" }] },
        ],
        badges: { alice: { text: "ASKING DNS", color: "#38bdf8" }, hacker: { text: "LISTENING!", color: "#f87171" } },
        packets: [{ path: ["alice", "dns"], label: "bank.com?", color: "#38bdf8", link: "blue" }],
      },
      {
        tab: "3. Hacker Races In",
        title: dnssecOn
          ? "DNSSEC catches Mallory's fake DNS reply and drops it!"
          : "Mallory races in FIRST with a FAKE DNS Reply!",
        desc: dnssecOn
          ? "Mallory tries to shout 'bank.com is 6.6.6.6!' first. Because DNSSEC is ON, Alice checks the digital signature, sees it is FAKE, and blocks it!"
          : "Classic DNS has no signature check! Mallory quickly sends a fake answer to Alice before 8.8.8.8 responds: 'bank.com is at 6.6.6.6!'",
        msg: { tone: "red", from: "Mallory (Fake DNS)", to: "Alice (192.168.1.10)", text: "LIE: bank.com -> 6.6.6.6 (My fake site!)" },
        notebooks: [
          { title: "Alice's DNS Cache", rows: dnssecOn ? [] : [{ k: "bank.com", v: "6.6.6.6", tag: "fake" }], poisoned: !dnssecOn },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Target", v: dnssecOn ? "Checking..." : "6.6.6.6!", tag: dnssecOn ? "ok" : "fake" }] },
        ],
        poisoned: dnssecOn ? [] : ["alice"],
        ripple: { node: dnssecOn ? "alice" : "hacker", color: dnssecOn ? "#34d399" : "#f87171" },
        badges: dnssecOn
          ? { alice: { text: "DNSSEC BLOCKED FAKE!", color: "#34d399" }, hacker: { text: "BLOCKED!", color: "#64748b" } }
          : { alice: { text: "CACHE POISONED!", color: "#f87171" }, hacker: { text: "SENT FAKE IP!", color: "#f87171" } },
        packets: dnssecOn
          ? [{ path: ["hacker", "alice"], label: "BLOCKED", color: "#f87171", link: "red", blocked: true }]
          : [{ path: ["hacker", "alice"], label: "Fake: 6.6.6.6", color: "#f87171", link: "red" }],
      },
      {
        tab: "4. Cache Result",
        title: dnssecOn
          ? "Real DNS Server's signed answer arrives safely!"
          : "Alice ignores the late real DNS reply and keeps 6.6.6.6",
        desc: dnssecOn
          ? "The real DNS Server sends the verified answer (93.184.216.34). Alice saves the real IP safely!"
          : "When the real DNS Server finally answers, Alice's computer already saved Mallory's lie (6.6.6.6) and ignores the real answer!",
        msg: {
          tone: dnssecOn ? "green" : "red",
          from: "Real DNS Server (8.8.8.8)",
          to: "Alice (192.168.1.10)",
          text: dnssecOn ? "Verified: bank.com -> 93.184.216.34" : "Real reply arrived too late (Ignored!)",
        },
        notebooks: [
          { title: "Alice's DNS Cache", rows: savedAlice, poisoned: !dnssecOn },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Using IP", v: dnssecOn ? "93.184.216.34" : "6.6.6.6", tag: dnssecOn ? "new" : "fake" }] },
        ],
        poisoned: dnssecOn ? [] : ["alice"],
        badges: dnssecOn
          ? { alice: { text: "VERIFIED IP!", color: "#34d399" } }
          : { alice: { text: "POISONED (6.6.6.6)", color: "#f87171" }, dns: { text: "IGNORED", color: "#64748b" } },
        packets: dnssecOn
          ? [{ path: ["dns", "alice"], label: "Signed OK", color: "#34d399", link: "green" }]
          : [{ path: ["dns", "alice"], label: "Too Late", color: "#64748b", link: "blue", blocked: true }],
      },
      {
        tab: "5. Sent to Site",
        title: dnssecOn
          ? "Alice visits the REAL bank.com safely!"
          : certOn
          ? "Browser lands on 6.6.6.6 — HTTPS spots the FAKE site!"
          : "Alice's browser opens Mallory's FAKE bank.com!",
        desc: dnssecOn
          ? "Because DNSSEC blocked the fake answer, Alice connects straight to the real bank.com (93.184.216.34)."
          : certOn
          ? "Alice connects to 6.6.6.6, BUT the fake site has no valid HTTPS certificate for bank.com! Her browser flashes a big warning: 'DO NOT PROCEED!'"
          : "Alice connects to 6.6.6.6. Mallory displays an identical copy of bank.com — the address bar still says 'bank.com', so Alice thinks it's real!",
        msg: {
          tone: dnssecOn || certOn ? "green" : "red",
          from: "Alice (Browser)",
          to: dnssecOn ? "Real bank.com (93.184.216.34)" : "Fake bank.com (6.6.6.6)",
          text: dnssecOn
            ? "Loaded real bank.com safely!"
            : certOn
            ? "BROWSER ALERT: Invalid HTTPS Certificate! Stopping Alice."
            : "Showing fake lookalike bank page...",
        },
        notebooks: [
          { title: "Alice's DNS Cache", rows: savedAlice, poisoned: !dnssecOn },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Address Bar", rows: [{ k: "Page", v: dnssecOn ? "Real Bank" : certOn ? "BLOCKED WARN" : "Fake Bank!", tag: dnssecOn || certOn ? "new" : "fake" }] },
        ],
        poisoned: dnssecOn ? [] : ["alice", "fakeSite"],
        badges: dnssecOn
          ? { realSite: { text: "REAL BANK!", color: "#34d399" } }
          : {
              alice: { text: certOn ? "HTTPS WARNING!" : "FOOLED!", color: certOn ? "#34d399" : "#f87171" },
              fakeSite: { text: certOn ? "CAUGHT!" : "FAKE PAGE LOADED", color: certOn ? "#34d399" : "#f87171" },
            },
        packets: dnssecOn
          ? [{ path: ["alice", "realSite"], label: "Real Site", color: "#34d399", link: "green" }]
          : [{ path: ["alice", "fakeSite"], label: certOn ? "Cert Error!" : "Visits Fake!", color: "#f87171", link: "red" }],
      },
      {
        tab: "6. Final Result",
        title: dnssecOn || certOn
          ? "Alice's password is SAFE!"
          : "Alice types her password into the Fake Site — Stolen!",
        desc: dnssecOn
          ? "DNSSEC kept Alice on the real website from the start. Attack completely failed!"
          : certOn
          ? "Because the browser's HTTPS Certificate warning stopped Alice, she did not type her password into the fake page!"
          : "Alice logs into the fake page. Mallory captures her username and password and sends them back to her own control panel!",
        msg: {
          tone: dnssecOn || certOn ? "green" : "red",
          from: dnssecOn || certOn ? "Security Check" : "Fake bank.com (6.6.6.6)",
          to: dnssecOn || certOn ? "Alice" : "Mallory (Hacker)",
          text: dnssecOn || certOn
            ? "Password protected! Never sent to attacker."
            : "Captured: user=alice, pass=myBankPass99!",
        },
        notebooks: [
          { title: "Alice's DNS Cache", rows: savedAlice, poisoned: !dnssecOn },
          { title: "Real DNS Server (8.8.8.8)", rows: dnsRecords },
          { title: "Browser Status", rows: [{ k: "Result", v: dnssecOn || certOn ? "SAFE" : "STOLEN!", tag: dnssecOn || certOn ? "new" : "fake" }] },
        ],
        poisoned: dnssecOn ? [] : ["alice", "fakeSite"],
        badges: dnssecOn || certOn
          ? { alice: { text: "PASSWORD SAFE!", color: "#34d399" } }
          : { hacker: { text: "GOT PASSWORD!", color: "#f87171" }, fakeSite: { text: "STOLEN!", color: "#f87171" } },
        packets: dnssecOn || certOn
          ? []
          : [{ path: ["fakeSite", "hacker"], label: "Stole Login!", color: "#f87171", link: "red" }],
      },
    ];
  }

  // 4. Quiz (2 ARP + 2 DNS)
  const QUIZ = [
    {
      id: "q1",
      q: "1. What does ARP find for a computer?",
      opts: ["A website's password", "A device's MAC address from its IP address", "Your Wi-Fi speed"],
      ans: 1,
      note: "ARP translates an IP address (house address) into a MAC address (device ID).",
    },
    {
      id: "q2",
      q: "2. Why can a hacker perform ARP Spoofing?",
      opts: ["Devices trust ARP replies without checking who sent them", "Switches turn off at night", "IP addresses expire every second"],
      ans: 0,
      note: "Classic ARP has no identity check, so devices believe fake ARP replies.",
    },
    {
      id: "q3",
      q: "3. What does DNS do when you type bank.com?",
      opts: ["Encrypts your keyboard", "Looks up the website's IP address (like a phonebook)", "Deletes old browser tabs"],
      ans: 1,
      note: "DNS turns easy website names (bank.com) into server IP numbers (93.184.216.34).",
    },
    {
      id: "q4",
      q: "4. What happens during DNS Spoofing?",
      opts: ["A fake DNS answer sends you to a hacker's lookalike IP address", "Your monitor turns off", "Your router speeds up"],
      ans: 0,
      note: "Fake DNS points a real domain name (like bank.com) to the attacker's fake server IP.",
    },
  ];

  // 5. DOM Elements
  const dom = {
    tabs: document.querySelectorAll(".tab-btn"),
    keyStrip: document.getElementById("keyStrip"),
    lessonView: document.getElementById("lessonView"),
    safeView: document.getElementById("safeView"),
    stepTracker: document.getElementById("stepTracker"),
    arpSafetyBar: document.getElementById("arpSafetyBar"),
    dnsSafetyBar: document.getElementById("dnsSafetyBar"),
    toggleGuard: document.getElementById("toggleGuard"),
    toggleHttps: document.getElementById("toggleHttps"),
    toggleDnssec: document.getElementById("toggleDnssec"),
    toggleCert: document.getElementById("toggleCert"),
    linksLayer: document.getElementById("linksLayer"),
    effectsLayer: document.getElementById("effectsLayer"),
    nodesLayer: document.getElementById("nodesLayer"),
    packetsLayer: document.getElementById("packetsLayer"),
    stepCounter: document.getElementById("stepCounter"),
    stepTitle: document.getElementById("stepTitle"),
    stepDesc: document.getElementById("stepDesc"),
    btnReset: document.getElementById("btnReset"),
    btnPrev: document.getElementById("btnPrev"),
    btnPlay: document.getElementById("btnPlay"),
    btnNext: document.getElementById("btnNext"),
    messageCard: document.getElementById("messageCard"),
    notebooksTitle: document.getElementById("notebooksTitle"),
    notebooksContainer: document.getElementById("notebooksContainer"),
    quizBox: document.getElementById("quizBox"),
    quizScore: document.getElementById("quizScore"),
  };

  // 6. SVG Helpers
  const SVG_NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  }

  function drawTopology() {
    const topo = getTopology();
    dom.linksLayer.innerHTML = "";
    dom.nodesLayer.innerHTML = "";

    for (const [a, b] of topo.links) {
      dom.linksLayer.appendChild(
        el("line", {
          id: `link-${a}-${b}`,
          class: "net-link",
          x1: topo.nodes[a].x,
          y1: topo.nodes[a].y,
          x2: topo.nodes[b].x,
          y2: topo.nodes[b].y,
        })
      );
    }

    for (const n of Object.values(topo.nodes)) {
      const g = el("g", {
        id: `node-${n.id}`,
        class: `node-group ${n.kind}`,
        transform: `translate(${n.x - n.w / 2}, ${n.y - n.h / 2})`,
      });

      const box = el("rect", { class: "node-box", width: n.w, height: n.h, rx: 14 });
      const strip = el("rect", { x: 2, y: 2, width: n.w - 4, height: 6, rx: 4, fill: n.color });

      const name = el("text", { x: 16, y: 33, class: "node-name" });
      name.textContent = n.name;

      const info = el("text", { x: 16, y: 56, class: "node-sub" });
      info.textContent = n.sub;

      const badge = el("text", { id: `badge-${n.id}`, x: 16, y: 80, class: "node-badge", fill: n.color });
      badge.textContent = "READY";

      g.append(box, strip, name, info, badge);
      dom.nodesLayer.appendChild(g);
    }
  }

  // 7. Packet Animation
  function stopAnimation() {
    if (state.rafId) cancelAnimationFrame(state.rafId);
    state.rafId = null;
    dom.packetsLayer.innerHTML = "";
    dom.effectsLayer.innerHTML = "";
    document.querySelectorAll(".net-link").forEach((l) => l.setAttribute("class", "net-link"));
  }

  function animateStep(step) {
    stopAnimation();
    const topo = getTopology();

    if (step.ripple) {
      const rn = topo.nodes[step.ripple.node];
      if (rn) {
        dom.effectsLayer.appendChild(
          el("circle", { cx: rn.x, cy: rn.y, r: 24, stroke: step.ripple.color, class: "ripple-ring" })
        );
      }
    }

    if (!step.packets || step.packets.length === 0) return;

    const movers = step.packets.map((p) => {
      for (let i = 0; i < p.path.length - 1; i++) {
        const a = p.path[i];
        const b = p.path[i + 1];
        const link = document.getElementById(`link-${a}-${b}`) || document.getElementById(`link-${b}-${a}`);
        if (link) link.classList.add(p.link);
      }

      const g = el("g", { filter: "url(#glow)" });
      g.appendChild(
        el("rect", { x: -62, y: -17, width: 124, height: 34, rx: 10, fill: "#0f172a", stroke: p.color, "stroke-width": 2.6 })
      );
      const txt = el("text", {
        x: 0,
        y: 5,
        "text-anchor": "middle",
        fill: p.color,
        "font-size": "13",
        "font-weight": "700",
        "font-family": "monospace",
      });
      txt.textContent = p.label;
      g.appendChild(txt);
      dom.packetsLayer.appendChild(g);

      const pts = p.path.map((id) => topo.nodes[id]);
      const segs = [];
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        segs.push({ a: pts[i], b: pts[i + 1], len });
        total += len;
      }
      return { g, segs, total, blocked: p.blocked, marked: false };
    });

    const duration = 1450;
    let start = null;

    function frame(ts) {
      if (!start) start = ts;
      const t = Math.min((ts - start) / duration, 1);

      for (const m of movers) {
        let dist = t * m.total;
        let pos = m.segs[m.segs.length - 1].b;
        for (const s of m.segs) {
          if (dist <= s.len) {
            const k = s.len === 0 ? 1 : dist / s.len;
            pos = { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k };
            break;
          }
          dist -= s.len;
        }
        m.g.setAttribute("transform", `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);

        if (t === 1 && m.blocked && !m.marked) {
          m.marked = true;
          m.g.setAttribute("opacity", "0.35");
          const xText = el("text", {
            x: pos.x,
            y: pos.y - 24,
            "text-anchor": "middle",
            fill: "#34d399",
            "font-size": "14",
            "font-weight": "700",
          });
          xText.textContent = "✖ BLOCKED!";
          dom.effectsLayer.appendChild(xText);
        }
      }

      if (t < 1) {
        state.rafId = requestAnimationFrame(frame);
      } else {
        state.rafId = null;
      }
    }

    state.rafId = requestAnimationFrame(frame);
  }

  // 8. Render UI
  function updateKeyStrip() {
    if (isDnsMode()) {
      dom.keyStrip.innerHTML = `
        <span><strong>Domain Name</strong> = Website Name (<code>bank.com</code>)</span>
        <span><strong>IP Address</strong> = Server Number (<code>93.184.216.34</code>)</span>
        <span><strong>DNS Server</strong> = Internet Phonebook (<code>8.8.8.8</code>)</span>
      `;
    } else {
      dom.keyStrip.innerHTML = `
        <span><strong>IP Address</strong> = House Address (<code>192.168.1.20</code>)</span>
        <span><strong>MAC Address</strong> = Device ID (<code>BB:02</code>)</span>
        <span><strong>ARP Table</strong> = Address Notebook inside each device</span>
      `;
    }
  }

  function renderStep() {
    const steps = getSteps();
    if (state.step >= steps.length) state.step = steps.length - 1;
    const s = steps[state.step];
    const topo = getTopology();

    dom.stepTracker.innerHTML = steps
      .map((item, i) => {
        const cls = [
          "step-tab",
          isAttackMode() ? "spoof" : "",
          i < state.step ? "done" : "",
          i === state.step ? "active" : "",
        ]
          .filter(Boolean)
          .join(" ");
        return `<button class="${cls}" data-i="${i}">${item.tab}</button>`;
      })
      .join("");

    dom.stepTracker.querySelectorAll(".step-tab").forEach((b) => {
      b.addEventListener("click", () => {
        stopAutoPlay();
        state.step = Number(b.dataset.i);
        renderStep();
      });
    });

    dom.stepCounter.textContent = `Step ${state.step + 1} of ${steps.length}`;
    dom.stepTitle.textContent = s.title;
    dom.stepDesc.textContent = s.desc;
    dom.btnPrev.disabled = state.step === 0;
    dom.btnNext.disabled = state.step === steps.length - 1;

    const poisoned = s.poisoned || [];
    for (const n of Object.values(topo.nodes)) {
      const g = document.getElementById(`node-${n.id}`);
      const b = document.getElementById(`badge-${n.id}`);
      if (!g || !b) continue;
      g.classList.toggle("poisoned", poisoned.includes(n.id));
      if (s.badges && s.badges[n.id]) {
        b.textContent = s.badges[n.id].text;
        b.setAttribute("fill", s.badges[n.id].color);
      } else {
        b.textContent = n.id === "switch" && state.guardOn ? "PROTECTION ON" : "ONLINE";
        b.setAttribute("fill", n.id === "switch" && state.guardOn ? "#34d399" : n.color);
      }
    }

    dom.messageCard.className = `message-card ${s.msg.tone}`;
    dom.messageCard.innerHTML = `
      <div class="msg-row"><span>From:</span><strong>${s.msg.from}</strong></div>
      <div class="msg-row"><span>To:</span><strong>${s.msg.to}</strong></div>
      <div class="msg-bubble">${s.msg.text}</div>
    `;

    dom.notebooksTitle.textContent = isDnsMode()
      ? "DNS Phonebooks & Browser Status"
      : "Address Notebooks (ARP Tables)";

    dom.notebooksContainer.innerHTML = s.notebooks
      .map((bk) => {
        const rows =
          bk.rows.length === 0
            ? `<div class="nb-empty">Empty</div>`
            : bk.rows
                .map(
                  (r) =>
                    `<div class="nb-entry ${r.tag}"><span>${r.k}</span><span>→ ${r.v}</span></div>`
                )
                .join("");
        return `
          <div class="notebook ${bk.poisoned ? "poisoned" : ""}">
            <div class="notebook-head"><span>${bk.title}</span><span>${bk.poisoned ? "POISONED!" : ""}</span></div>
            <div class="notebook-rows">${rows}</div>
          </div>`;
      })
      .join("");

    animateStep(s);
  }

  function renderQuiz() {
    const score = Object.values(state.quizAnswers).filter((a) => a.ok).length;
    dom.quizScore.textContent = `${score} / ${QUIZ.length}`;

    dom.quizBox.innerHTML = QUIZ.map((item) => {
      const picked = state.quizAnswers[item.id];
      const done = picked !== undefined;
      return `
        <div class="quiz-q">
          <p>${item.q}</p>
          <div class="quiz-opts">
            ${item.opts
              .map((opt, idx) => {
                let cls = "quiz-opt";
                if (done) {
                  if (idx === item.ans) cls += " correct";
                  else if (idx === picked.idx) cls += " wrong";
                }
                return `<button class="${cls}" data-id="${item.id}" data-idx="${idx}" ${done ? "disabled" : ""}>${opt}</button>`;
              })
              .join("")}
          </div>
          ${done ? `<div class="quiz-note">${picked.ok ? "Nice! " : "Good try — "}${item.note}</div>` : ""}
        </div>`;
    }).join("");

    dom.quizBox.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = QUIZ.find((q) => q.id === btn.dataset.id);
        const idx = Number(btn.dataset.idx);
        state.quizAnswers[item.id] = { idx, ok: idx === item.ans };
        renderQuiz();
      });
    });
  }

  // 9. Controls & Keyboard Navigation
  function stopAutoPlay() {
    state.playing = false;
    if (state.timerId) clearTimeout(state.timerId);
    state.timerId = null;
    dom.btnPlay.textContent = "▶ Auto Play";
  }

  function tickAutoPlay() {
    if (!state.playing) return;
    const steps = getSteps();
    if (state.step >= steps.length - 1) {
      stopAutoPlay();
      return;
    }
    state.timerId = setTimeout(() => {
      if (!state.playing) return;
      state.step += 1;
      renderStep();
      tickAutoPlay();
    }, 2600);
  }

  function nextStep() {
    stopAutoPlay();
    const steps = getSteps();
    if (state.step < steps.length - 1) {
      state.step += 1;
      renderStep();
    }
  }

  function prevStep() {
    stopAutoPlay();
    if (state.step > 0) {
      state.step -= 1;
      renderStep();
    }
  }

  function toggleAutoPlay() {
    if (state.playing) {
      stopAutoPlay();
      return;
    }
    const steps = getSteps();
    if (state.step >= steps.length - 1) {
      state.step = 0;
      renderStep();
    }
    state.playing = true;
    dom.btnPlay.textContent = "⏸ Pause";
    tickAutoPlay();
  }

  function setMode(mode) {
    stopAutoPlay();
    state.mode = mode;
    state.step = 0;

    dom.tabs.forEach((t) => {
      const on = t.dataset.mode === mode;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });

    updateKeyStrip();

    if (mode === "safe") {
      dom.lessonView.classList.add("hidden");
      dom.safeView.classList.remove("hidden");
      renderQuiz();
      return;
    }

    dom.lessonView.classList.remove("hidden");
    dom.safeView.classList.add("hidden");
    dom.arpSafetyBar.classList.toggle("hidden", mode !== "spoof");
    dom.dnsSafetyBar.classList.toggle("hidden", mode !== "dns_spoof");

    drawTopology();
    renderStep();
  }

  dom.tabs.forEach((t) => t.addEventListener("click", () => setMode(t.dataset.mode)));
  dom.btnReset.addEventListener("click", () => {
    stopAutoPlay();
    state.step = 0;
    renderStep();
  });
  dom.btnPrev.addEventListener("click", prevStep);
  dom.btnNext.addEventListener("click", nextStep);
  dom.btnPlay.addEventListener("click", toggleAutoPlay);

  dom.toggleGuard.addEventListener("change", (e) => {
    state.guardOn = e.target.checked;
    renderStep();
  });

  dom.toggleHttps.addEventListener("change", (e) => {
    state.httpsOn = e.target.checked;
    renderStep();
  });

  dom.toggleDnssec.addEventListener("change", (e) => {
    state.dnssecOn = e.target.checked;
    renderStep();
  });

  dom.toggleCert.addEventListener("change", (e) => {
    state.certOn = e.target.checked;
    renderStep();
  });

  document.addEventListener("keydown", (e) => {
    if (state.mode === "safe") return;
    if (e.key === "ArrowRight") nextStep();
    else if (e.key === "ArrowLeft") prevStep();
    else if (e.key === " ") {
      if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
      e.preventDefault();
      toggleAutoPlay();
    }
  });

  renderQuiz();
  setMode("arp");
})();
