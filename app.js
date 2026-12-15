const nodes = {
  start: {
    q: "What is the main symptom?",
    choices: [
      { label: "No Wi‑Fi networks / cannot connect to SSID", next: "wifi_join" },
      { label: "Connected to Wi‑Fi/LAN but no internet", next: "no_internet" },
      { label: "Only some websites or apps fail", next: "partial" },
      { label: "Multiple users / whole room affected", next: "broad" },
    ],
  },
  wifi_join: {
    q: "Can the user see the corporate SSID in the Wi‑Fi list?",
    choices: [
      {
        label: "No SSID visible",
        result:
          "Next checks: confirm wireless adapter enabled, toggle airplane mode, move closer to AP, ask nearby device if SSID is visible. If only one laptop misses SSID → driver/adapter. If everyone misses SSID → AP/controller issue — escalate with room name.",
      },
      {
        label: "SSID visible but password/auth fails",
        result:
          "Next checks: verify correct SSID (corp vs guest), reset Wi‑Fi profile (forget network), confirm user credentials/MFA, check certificate/802.1X if used. Capture exact auth error text in the ticket.",
      },
      {
        label: "Joins SSID then drops repeatedly",
        result:
          "Next checks: signal strength, band (try 5 GHz), power settings that sleep Wi‑Fi, known bad AP nearby, update Wi‑Fi driver. Note time + location for network team.",
      },
    ],
  },
  no_internet: {
    q: "Does the device have a valid IP address (not 169.254.x.x)?",
    choices: [
      {
        label: "Has 169.254.x.x or no IP",
        result:
          "DHCP failed. Next: renew lease (`ipconfig /renew`), test Ethernet cable/another port, check if other users also lack DHCP. Escalate to network if switch/AP DHCP path is down.",
      },
      {
        label: "Has valid IP",
        next: "gateway",
      },
    ],
  },
  gateway: {
    q: "Can you ping the default gateway?",
    choices: [
      {
        label: "Gateway ping fails",
        result:
          "Local LAN path issue. Next: reseat cable, try known-good port, check link lights, temporary static IP test only if approved. Escalate with switch/port info if available.",
      },
      {
        label: "Gateway works",
        next: "dns",
      },
    ],
  },
  dns: {
    q: "Does ping to 8.8.8.8 (or 1.1.1.1) work?",
    choices: [
      {
        label: "Public IP ping works, websites fail",
        result:
          "Likely DNS/proxy. Next: try browsing by IP if allowed, flush DNS (`ipconfig /flushdns`), check DNS servers in IP settings, verify proxy/VPN requirements.",
      },
      {
        label: "Public IP ping also fails",
        result:
          "Upstream routing/firewall/WAN. Confirm if multiple users affected. Escalate to network with traceroute/ping results and time window.",
      },
    ],
  },
  partial: {
    q: "Is it one app/site or many?",
    choices: [
      {
        label: "One site/app only",
        result:
          "Likely app/server or DNS cache for that host. Next: try another browser/network, clear DNS, check status page, confirm VPN needed. Not a full network outage.",
      },
      {
        label: "Many sites / slow everywhere",
        result:
          "Treat as capacity or path issue. Next: speed test, compare Ethernet vs Wi‑Fi, check VPN on/off, move AP, collect samples from a second device in same spot.",
      },
    ],
  },
  broad: {
    q: "How wide is the impact?",
    choices: [
      {
        label: "One meeting room / one AP zone",
        result:
          "Suspect AP/switch port/PoE. Next: reboot AP only if runbook allows, check nearby rooms, open high-priority ticket with floor/room/AP ID and start time.",
      },
      {
        label: "Whole floor or office",
        result:
          "Escalate immediately to network/on-call. Avoid random changes. Collect: first report time, which services fail (internet, internal apps, printing), and whether wired and wireless both fail.",
      },
    ],
  },
};

const trail = [];

function crumbs() {
  if (!trail.length) return "";
  return `<div class="crumbs">${trail.map((step) => `<span>${step}</span>`).join("")}</div>`;
}

function render(nodeKey = "start", choiceLabel) {
  if (nodeKey === "start") trail.length = 0;
  else if (choiceLabel) trail.push(choiceLabel);
  const node = nodes[nodeKey];
  const el = document.getElementById("wizard");
  if (node.result) {
    el.innerHTML = `${crumbs()}<div class="result"><p class="q">Recommended next checks</p><p>${node.result}</p><p class="meta">Document these steps in the ticket.</p><button class="secondary" data-restart="1">Start over</button></div>`;
    return;
  }
  el.innerHTML = `${crumbs()}<p class="q">${node.q}</p><div class="choices">${node.choices
    .map((c, i) => `<button data-i="${i}">${c.label}</button>`)
    .join("")}</div>`;
  el.querySelectorAll("button[data-i]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = node.choices[Number(btn.dataset.i)];
      if (choice.result) {
        if (choice.label) trail.push(choice.label);
        el.innerHTML = `${crumbs()}<div class="result"><p class="q">Recommended next checks</p><p>${choice.result}</p><p class="meta">Document these steps in the ticket.</p><button class="secondary" data-restart="1">Start over</button></div>`;
        el.querySelector("[data-restart]").onclick = () => render("start");
        return;
      }
      render(choice.next, choice.label);
    });
  });
}

document.getElementById("wizard").addEventListener("click", (e) => {
  if (e.target.matches("[data-restart]")) render("start");
});

render("start");
