/* ==========================================================================
   Frame Relay WAN Configuration - Interactive JavaScript
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initMobileNav();
  initConceptCards();
  initTopologySimulator();
  initCliExplorer();
  initQuiz();
  initLanCommunication();
});

/* --------------------------------------------------------------------------
   1. Mobile Navigation Toggle
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const toggle = document.getElementById('navToggle');
  const menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* --------------------------------------------------------------------------
   2. Expandable Concept Cards
   -------------------------------------------------------------------------- */
function initConceptCards() {
  const buttons = document.querySelectorAll('.learn-more-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.concept-card');
      const details = card.querySelector('.concept-details');
      const expanded = btn.getAttribute('aria-expanded') === 'true';

      btn.setAttribute('aria-expanded', String(!expanded));
      btn.textContent = expanded ? 'Learn More' : 'Show Less';
      details.hidden = expanded;
    });
  });
}

/* --------------------------------------------------------------------------
   3. Interactive Network Topology & PVC Simulator
   -------------------------------------------------------------------------- */
function initTopologySimulator() {
  const pvcState = {
    pvc1: { active: true, pathId: 'pvc1Path', tableId: 'tablePvc1Status', label: 'HQ (102) ↔ Branch-1 (201)', target: 'Branch-1 (192.168.12.2)' },
    pvc2: { active: true, pathId: 'pvc2Path', tableId: 'tablePvc2Status', label: 'HQ (103) ↔ Branch-2 (301)', target: 'Branch-2 (192.168.13.2)' }
  };

  const packetDot = document.getElementById('packetDot');
  const simOutput = document.getElementById('simOutput');
  const pvcSelect = document.getElementById('pvcSelect');
  const ping1Btn = document.getElementById('pingBranch1Btn');
  const ping2Btn = document.getElementById('pingBranch2Btn');
  const failBtn = document.getElementById('failPvcBtn');
  const restoreBtn = document.getElementById('restorePvcBtn');

  let isAnimating = false;

  function updateLinkVisuals() {
    Object.keys(pvcState).forEach((key) => {
      const pvc = pvcState[key];
      const pathEl = document.getElementById(pvc.pathId);
      const tableBadge = document.getElementById(pvc.tableId);

      pathEl.classList.remove('active', 'inactive', 'transmitting', 'idle');
      pathEl.classList.add(pvc.active ? 'active' : 'inactive');

      if (tableBadge) {
        tableBadge.className = pvc.active ? 'badge-active' : 'badge-inactive';
        tableBadge.textContent = pvc.active ? 'Active' : 'Inactive';
      }
    });
  }

  function renderSimLog(statusHtml, sent, received, rtt, connStatus) {
    simOutput.innerHTML = `
      <div class="sim-output-header">Simulation Log</div>
      <p class="sim-status-line">${statusHtml}</p>
      <ul class="sim-metrics">
        <li>Packet Sent: ${sent}</li>
        <li>Packet Received: ${received}</li>
        <li>Simulated Response Time: ${rtt}</li>
        <li>Connection Status: ${connStatus}</li>
      </ul>
      <p class="sim-disclaimer">Note: This is a visual educational simulation. No real ICMP packets are transmitted and no physical Cisco router is connected.</p>
    `;
  }

  function simulatePing(pvcKey) {
    if (isAnimating) return;
    const pvc = pvcState[pvcKey];
    const pathEl = document.getElementById(pvc.pathId);

    if (!pvc.active) {
      renderSimLog(
        `<strong>Failure:</strong> Cannot reach ${pvc.target}. ${pvc.label} is <span class="badge-inactive">INACTIVE</span>.`,
        '1 (Dropped at HQ)',
        '0',
        'Request Timed Out',
        'INACTIVE (LMI Down)'
      );
      return;
    }

    isAnimating = true;
    pathEl.classList.remove('active');
    pathEl.classList.add('transmitting');
    packetDot.setAttribute('visibility', 'visible');

    const totalLength = pathEl.getTotalLength();
    const duration = 1300;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Travel forward (0 -> 0.5) then return (0.5 -> 1)
      const distProgress = progress <= 0.5 ? progress * 2 : (1 - progress) * 2;
      const point = pathEl.getPointAtLength(distProgress * totalLength);
      packetDot.setAttribute('cx', point.x);
      packetDot.setAttribute('cy', point.y);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        packetDot.setAttribute('visibility', 'hidden');
        pathEl.classList.remove('transmitting');
        pathEl.classList.add(pvc.active ? 'active' : 'inactive');
        isAnimating = false;

        const rtt = pvcKey === 'pvc1' ? '14 ms' : '18 ms';
        renderSimLog(
          `<strong>Success:</strong> Ping reply from ${pvc.target} via ${pvc.label}.`,
          '1 (HQ → Cloud → Branch)',
          '1 (Echo Reply Received)',
          rtt,
          'ACTIVE'
        );
      }
    }

    requestAnimationFrame(step);
  }

  ping1Btn.addEventListener('click', () => simulatePing('pvc1'));
  ping2Btn.addEventListener('click', () => simulatePing('pvc2'));

  failBtn.addEventListener('click', () => {
    const key = pvcSelect.value;
    pvcState[key].active = false;
    updateLinkVisuals();
    renderSimLog(
      `<strong>Link Failure Simulated:</strong> ${pvcState[key].label} is now <span class="badge-inactive">INACTIVE</span>.`,
      '—',
      '—',
      '—',
      'INACTIVE (PVC Down)'
    );
  });

  restoreBtn.addEventListener('click', () => {
    const key = pvcSelect.value;
    pvcState[key].active = true;
    updateLinkVisuals();
    renderSimLog(
      `<strong>PVC Restored:</strong> ${pvcState[key].label} is back <span class="badge-active">ACTIVE</span>.`,
      '—',
      '—',
      '—',
      'ACTIVE'
    );
  });

  updateLinkVisuals();

  // Allow LAN chat to trigger educational packet animation on the topology
  window.triggerTopologyPacket = (sender, receiver) => {
    if (isAnimating || !pvcState.pvc1.active) return;
    const pathEl = document.getElementById('pvc1Path');
    isAnimating = true;
    pathEl.classList.remove('active');
    pathEl.classList.add('transmitting');
    packetDot.setAttribute('visibility', 'visible');

    const totalLength = pathEl.getTotalLength();
    const duration = 900;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const point = pathEl.getPointAtLength(progress * totalLength);
      packetDot.setAttribute('cx', point.x);
      packetDot.setAttribute('cy', point.y);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        packetDot.setAttribute('visibility', 'hidden');
        pathEl.classList.remove('transmitting');
        pathEl.classList.add(pvcState.pvc1.active ? 'active' : 'inactive');
        isAnimating = false;
        renderSimLog(
          `<strong>LAN Message Visualized:</strong> ${sender} &rarr; ${receiver} (Educational Topology View).`,
          '1 (Visualized)',
          '1 (Delivered via Socket.IO)',
          'LAN (< 5 ms)',
          'ACTIVE'
        );
      }
    }
    requestAnimationFrame(step);
  };
}

/* --------------------------------------------------------------------------
   4. CLI Configuration Explorer
   -------------------------------------------------------------------------- */
function initCliExplorer() {
  const cliData = {
    switch: {
      title: 'FR-Switch(config)#',
      explanation: 'Enables Frame Relay switching globally and configures Serial0/0, Serial0/1, and Serial0/2 as DCE interfaces. Maps HQ DLCI 102 ↔ Branch-1 DLCI 201 and HQ DLCI 103 ↔ Branch-2 DLCI 301.',
      code: `! Enable Frame Relay switching on the router acting as FR Switch
frame-relay switching

interface Serial0/0
 no ip address
 encapsulation frame-relay
 clock rate 64000
 frame-relay intf-type dce
 frame-relay route 102 interface Serial0/1 201
 frame-relay route 103 interface Serial0/2 301
 no shutdown

interface Serial0/1
 no ip address
 encapsulation frame-relay
 clock rate 64000
 frame-relay intf-type dce
 frame-relay route 201 interface Serial0/0 102
 no shutdown

interface Serial0/2
 no ip address
 encapsulation frame-relay
 clock rate 64000
 frame-relay intf-type dce
 frame-relay route 301 interface Serial0/0 103
 no shutdown`
    },
    hq: {
      title: 'HQ-Router(config)#',
      explanation: 'Configures the HQ Hub router with Frame Relay encapsulation on Serial0/0 and creates two point-to-point subinterfaces (S0/0.1 for Branch-1 using DLCI 102, and S0/0.2 for Branch-2 using DLCI 103).',
      code: `interface Serial0/0
 no ip address
 encapsulation frame-relay
 no shutdown

! Subinterface to Branch-1
interface Serial0/0.1 point-to-point
 ip address 192.168.12.1 255.255.255.0
 frame-relay interface-dlci 102

! Subinterface to Branch-2
interface Serial0/0.2 point-to-point
 ip address 192.168.13.1 255.255.255.0
 frame-relay interface-dlci 103`
    },
    branch1: {
      title: 'Branch-1(config)#',
      explanation: 'Configures Branch-1 Spoke router with Frame Relay encapsulation on Serial0/0 and assigns IP 192.168.12.2 with local DLCI 201 on point-to-point subinterface S0/0.1.',
      code: `interface Serial0/0
 no ip address
 encapsulation frame-relay
 no shutdown

interface Serial0/0.1 point-to-point
 ip address 192.168.12.2 255.255.255.0
 frame-relay interface-dlci 201`
    },
    branch2: {
      title: 'Branch-2(config)#',
      explanation: 'Configures Branch-2 Spoke router with Frame Relay encapsulation on Serial0/0 and assigns IP 192.168.13.2 with local DLCI 301 on point-to-point subinterface S0/0.1.',
      code: `interface Serial0/0
 no ip address
 encapsulation frame-relay
 no shutdown

interface Serial0/0.1 point-to-point
 ip address 192.168.13.2 255.255.255.0
 frame-relay interface-dlci 301`
    },
    verify: {
      title: 'HQ-Router#',
      explanation: 'Essential Cisco IOS privileged EXEC commands to verify PVC status, Layer 3-to-DLCI mappings, LMI keepalives, interface status, and routing table entries.',
      code: `! Check PVC status (ACTIVE / INACTIVE / DELETED)
show frame-relay pvc

! Verify IP-to-DLCI mappings (Inverse ARP or static)
show frame-relay map

! Inspect LMI statistics and keepalive counters
show frame-relay lmi

! Check physical serial interface & encapsulation
show interfaces serial 0/0

! Quick summary of interface IPs and status
show ip interface brief

! Verify connected/static/dynamic routes
show ip route`
    }
  };

  const tabs = document.querySelectorAll('.cli-tab');
  const titleEl = document.getElementById('cliTitle');
  const codeEl = document.querySelector('#cliCodeBlock code');
  const expEl = document.getElementById('cliExplanation');
  const copyBtn = document.getElementById('copyCliBtn');

  let currentRawCode = '';

  function highlightIos(raw) {
    return raw
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^(!.*)$/gm, '<span class="tok-comment">$1</span>')
      .replace(/\b(interface|ip address|no ip address|encapsulation|frame-relay|clock rate|no shutdown|point-to-point|switching|intf-type|route|interface-dlci)\b/g, '<span class="tok-kw">$1</span>')
      .replace(/\b(show [a-z0-9\-\s]+)\b/g, '<span class="tok-cmd">$1</span>')
      .replace(/\b(\d{1,3}(?:\.\d{1,3}){3}|\d+)\b/g, '<span class="tok-num">$1</span>');
  }

  function renderTab(tabKey) {
    const item = cliData[tabKey];
    if (!item) return;

    currentRawCode = item.code;
    titleEl.textContent = item.title;
    codeEl.innerHTML = highlightIos(item.code);
    expEl.textContent = item.explanation;
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      renderTab(tab.dataset.tab);
    });
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentRawCode);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => {
        copyBtn.textContent = 'Copy Code';
      }, 1800);
    } catch {
      copyBtn.textContent = 'Copy Failed';
      setTimeout(() => {
        copyBtn.textContent = 'Copy Code';
      }, 1800);
    }
  });

  renderTab('switch');
}

/* --------------------------------------------------------------------------
   5. Interactive 5-Question Quiz
   -------------------------------------------------------------------------- */
function initQuiz() {
  const questionBank = [
    {
      q: 'In a Frame Relay WAN, which device acts as the DCE (Data Circuit-terminating Equipment)?',
      options: [
        'The customer HQ router',
        'The service provider Frame Relay switch',
        'The branch office PC',
        'The Ethernet LAN switch'
      ],
      answer: 1,
      explanation: 'The service provider’s Frame Relay switch acts as the DCE and provides clocking, while customer routers act as DTE.'
    },
    {
      q: 'Which statement is true about Data-Link Connection Identifiers (DLCIs)?',
      options: [
        'DLCIs must be globally unique across the entire internet',
        'DLCIs are Layer 3 IP addresses',
        'DLCIs are locally significant and can differ at each end of a PVC',
        'DLCIs are only used on Ethernet LANs'
      ],
      answer: 2,
      explanation: 'DLCIs only have local significance on a single serial link; the Frame Relay switch swaps them between ports.'
    },
    {
      q: 'What is the primary role of LMI (Local Management Interface) in Frame Relay?',
      options: [
        'Encrypting user data across the WAN',
        'Providing status information about the Frame Relay connection and PVCs',
        'Assigning public IPv4 addresses via DHCP',
        'Replacing the need for serial cables'
      ],
      answer: 1,
      explanation: 'LMI exchanges keepalives and reports whether PVCs are ACTIVE, INACTIVE, or DELETED.'
    },
    {
      q: 'Which protocol automatically maps a remote router’s Layer 3 IP address to a local DLCI?',
      options: [
        'Inverse ARP',
        'DNS',
        'OSPF',
        'STP'
      ],
      answer: 0,
      explanation: 'Inverse ARP discovers the IP address of the remote router at the other end of a PVC and maps it to the local DLCI.'
    },
    {
      q: 'What does a PVC (Permanent Virtual Circuit) provide in Frame Relay?',
      options: [
        'A temporary dial-up connection torn down after each packet',
        'A pre-configured logical path through the WAN cloud always ready for data',
        'A wireless mesh link between switches',
        'A physical fiber cable dedicated to one user'
      ],
      answer: 1,
      explanation: 'A PVC is a permanent logical circuit configured through the Frame Relay switch, eliminating call setup overhead.'
    },
    {
      q: 'Which Frame Relay encapsulation type should be used when connecting a Cisco router to a non-Cisco router?',
      options: [
        'Cisco',
        'HDLC',
        'IETF',
        'PPP'
      ],
      answer: 2,
      explanation: 'IETF is the open-standard Frame Relay encapsulation required for interoperability between Cisco and non-Cisco routers.'
    },
    {
      q: 'Which Cisco IOS command enables Frame Relay switching globally on a router acting as a Frame Relay switch?',
      options: [
        'frame-relay switching',
        'encapsulation frame-relay',
        'frame-relay intf-type dce',
        'ip routing'
      ],
      answer: 0,
      explanation: 'The global configuration command "frame-relay switching" allows a Cisco router to switch Frame Relay frames between serial interfaces.'
    },
    {
      q: 'In our Hub-and-Spoke topology, if HQ uses DLCI 102 to reach Branch-1, what DLCI does Branch-1 use to reach HQ?',
      options: [
        '102',
        '103',
        '201',
        '301'
      ],
      answer: 2,
      explanation: 'DLCIs are locally significant. HQ uses DLCI 102, while Branch-1 uses DLCI 201 on the same PVC.'
    },
    {
      q: 'Which Cisco IOS command displays the current status (ACTIVE, INACTIVE, or DELETED) of Frame Relay PVCs?',
      options: [
        'show ip route',
        'show frame-relay pvc',
        'show interfaces brief',
        'show cdp neighbors'
      ],
      answer: 1,
      explanation: '"show frame-relay pvc" displays detailed statistics and the operational status of each configured PVC.'
    },
    {
      q: 'Why are point-to-point subinterfaces commonly used on a Hub router in Frame Relay?',
      options: [
        'To allow each PVC to have its own IP subnet and avoid split-horizon issues',
        'To increase the physical clock rate of the serial cable',
        'To disable LMI keepalives',
        'To convert Layer 2 frames into Wi-Fi packets'
      ],
      answer: 0,
      explanation: 'Point-to-point subinterfaces assign a separate IP subnet per PVC, preventing distance-vector routing split-horizon problems.'
    },
    {
      q: 'What are the three standard LMI types supported by Cisco IOS?',
      options: [
        'TCP, UDP, and ICMP',
        'Cisco, ANSI, and Q933a',
        'OSPF, EIGRP, and RIP',
        'HDLC, PPP, and SLIP'
      ],
      answer: 1,
      explanation: 'Cisco, ANSI (T1.617 Annex D), and Q933a (ITU-T Q.933 Annex A) are the three standard Frame Relay LMI types.'
    },
    {
      q: 'What happens to simulated traffic if a PVC status changes to INACTIVE?',
      options: [
        'Traffic is automatically rerouted over Ethernet',
        'Packets cannot traverse that PVC until the link is restored',
        'The DLCI number automatically changes to 999',
        'Inverse ARP converts the PVC into a leased line'
      ],
      answer: 1,
      explanation: 'An INACTIVE PVC means the remote end is unreachable through the Frame Relay cloud, so frames on that PVC are dropped.'
    }
  ];

  function pickRandomQuestions(bank, count) {
    const copy = [...bank];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }

  let questions = pickRandomQuestions(questionBank, 5);

  const quizBody = document.getElementById('quizBody');
  const progressText = document.getElementById('quizProgressText');
  const scoreText = document.getElementById('quizScoreText');

  let currentIdx = 0;
  let score = 0;
  let answered = false;

  function renderQuestion() {
    if (currentIdx >= questions.length) {
      renderSummary();
      return;
    }

    answered = false;
    const item = questions[currentIdx];
    progressText.textContent = `Question ${currentIdx + 1} of ${questions.length}`;
    scoreText.textContent = `Score: ${score} / ${questions.length}`;

    quizBody.innerHTML = `
      <p class="quiz-question">${item.q}</p>
      <div class="quiz-options">
        ${item.options.map((opt, idx) => `<button class="quiz-option" data-idx="${idx}">${opt}</button>`).join('')}
      </div>
      <div id="quizFeedback" class="quiz-feedback" hidden></div>
      <div class="quiz-actions">
        <button id="nextQuestionBtn" class="btn btn-primary" hidden>${currentIdx === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}</button>
      </div>
    `;

    const optionBtns = quizBody.querySelectorAll('.quiz-option');
    const feedbackEl = document.getElementById('quizFeedback');
    const nextBtn = document.getElementById('nextQuestionBtn');

    optionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (answered) return;
        answered = true;

        const chosen = Number(btn.dataset.idx);
        const isCorrect = chosen === item.answer;
        if (isCorrect) score += 1;

        optionBtns.forEach((b, i) => {
          b.disabled = true;
          if (i === item.answer) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });

        scoreText.textContent = `Score: ${score} / ${questions.length}`;
        feedbackEl.innerHTML = `<strong>${isCorrect ? 'Correct!' : 'Incorrect.'}</strong> ${item.explanation}`;
        feedbackEl.hidden = false;
        nextBtn.hidden = false;
      });
    });

    nextBtn.addEventListener('click', () => {
      currentIdx += 1;
      renderQuestion();
    });
  }

  function renderSummary() {
    progressText.textContent = 'Quiz Complete';
    scoreText.textContent = `Final Score: ${score} / ${questions.length}`;

    let message = 'Good effort! Review the Core Concepts section and try again.';
    if (score === 5) message = 'Excellent! You have mastered Frame Relay WAN fundamentals.';
    else if (score >= 3) message = 'Great job! You have a solid grasp of PVCs, DLCIs, and LMI.';

    quizBody.innerHTML = `
      <p class="quiz-question">You scored ${score} out of ${questions.length}!</p>
      <p class="quiz-feedback">${message}</p>
      <div class="quiz-actions">
        <button id="restartQuizBtn" class="btn btn-secondary">Restart Quiz</button>
      </div>
    `;

    document.getElementById('restartQuizBtn').addEventListener('click', () => {
      questions = pickRandomQuestions(questionBank, 5);
      currentIdx = 0;
      score = 0;
      renderQuestion();
    });
  }

  renderQuestion();
}


/* --------------------------------------------------------------------------
   6. Real-Time LAN Communication (Socket.IO)
   -------------------------------------------------------------------------- */
function initLanCommunication() {
  const systemNameInput = document.getElementById('systemNameInput');
  const roomIdInput = document.getElementById('roomIdInput');
  const connectBtn = document.getElementById('connectBtn');
  const disconnectBtn = document.getElementById('disconnectBtn');
  const connStatus = document.getElementById('connStatus');
  const serverAddress = document.getElementById('serverAddress');
  const connectedCount = document.getElementById('connectedCount');
  const currentRoom = document.getElementById('currentRoom');
  const deliveryStatus = document.getElementById('deliveryStatus');
  const systemsListCount = document.getElementById('systemsListCount');
  const connectedSystemsList = document.getElementById('connectedSystemsList');
  const chatRoomBadge = document.getElementById('chatRoomBadge');
  const chatMessages = document.getElementById('chatMessages');
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const sendMsgBtn = document.getElementById('sendMsgBtn');

  if (!connectBtn) return;

  serverAddress.textContent = window.location.origin;

  if (typeof io === 'undefined') {
    connStatus.textContent = 'Server Offline';
    appendSystemNotice('Socket.IO client not loaded. Start the Node.js server (npm start) to use LAN chat.');
    return;
  }

  const socket = io();
  let mySystemName = '';
  let myRoomId = '';

  function setConnectedUI(isConnected, room = 'None') {
    connectBtn.disabled = isConnected;
    systemNameInput.disabled = isConnected;
    roomIdInput.disabled = isConnected;
    disconnectBtn.disabled = !isConnected;
    chatInput.disabled = !isConnected;
    sendMsgBtn.disabled = !isConnected;

    connStatus.className = isConnected ? 'badge-active' : 'badge-inactive';
    connStatus.textContent = isConnected ? 'Connected' : 'Disconnected';
    currentRoom.textContent = room;
    chatRoomBadge.textContent = `Room: ${isConnected ? room : '—'}`;
  }

  function appendSystemNotice(text) {
    const div = document.createElement('div');
    div.className = 'chat-system-msg';
    div.textContent = text;
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function appendChatMessage({ sender, message, timestamp }) {
    const isSelf = sender === mySystemName;
    const msgEl = document.createElement('div');
    msgEl.className = `chat-msg ${isSelf ? 'self' : ''}`;
    msgEl.innerHTML = `
      <div class="chat-msg-meta">
        <span></span>
        <span class="chat-msg-time"></span>
      </div>
      <div class="chat-msg-body"></div>
    `;
    msgEl.querySelector('.chat-msg-meta span:first-child').textContent = isSelf ? `${sender} (You)` : sender;
    msgEl.querySelector('.chat-msg-time').textContent = timestamp;
    msgEl.querySelector('.chat-msg-body').textContent = message;
    chatMessages.appendChild(msgEl);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function updateSystemsList(users) {
    connectedCount.textContent = users.length;
    systemsListCount.textContent = users.length;
    connectedSystemsList.innerHTML = '';

    if (users.length === 0) {
      connectedSystemsList.innerHTML = '<li class="empty-state">Not connected to any room.</li>';
      return;
    }

    users.forEach((name) => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="dot dot-green"></span><span></span>`;
      li.querySelector('span:last-child').textContent = name === mySystemName ? `${name} (You)` : name;
      connectedSystemsList.appendChild(li);
    });
  }

  connectBtn.addEventListener('click', () => {
    const name = systemNameInput.value.trim();
    const room = roomIdInput.value.trim();

    if (!name || !room) {
      appendSystemNotice('Please enter both a System Name and a Room ID.');
      return;
    }

    socket.emit('join-room', { systemName: name, roomId: room }, (res) => {
      if (!res || !res.ok) {
        appendSystemNotice(res?.error || 'Failed to join room.');
        return;
      }
      mySystemName = name;
      myRoomId = room;
      setConnectedUI(true, room);
      updateSystemsList(res.users);
      deliveryStatus.textContent = 'Ready';
      appendSystemNotice(`Connected to room "${room}" as "${name}".`);
    });
  });

  disconnectBtn.addEventListener('click', () => {
    socket.emit('leave-room');
    setConnectedUI(false);
    updateSystemsList([]);
    deliveryStatus.textContent = 'Disconnected';
    appendSystemNotice(`Disconnected from room "${myRoomId}".`);
    myRoomId = '';
  });

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    deliveryStatus.textContent = 'Sending...';
    socket.emit('send-message', { message: text }, (res) => {
      if (res && res.ok) {
        deliveryStatus.textContent = `Delivered (${res.timestamp})`;
        if (typeof window.triggerTopologyPacket === 'function') {
          window.triggerTopologyPacket(mySystemName, `Room ${myRoomId}`);
        }
      } else {
        deliveryStatus.textContent = 'Delivery Failed';
        appendSystemNotice(res?.error || 'Message failed to send.');
      }
    });

    chatInput.value = '';
    chatInput.focus();
  });

  socket.on('room-users', (users) => {
    updateSystemsList(users);
  });

  socket.on('receive-message', (payload) => {
    appendChatMessage(payload);
    if (payload.sender !== mySystemName && typeof window.triggerTopologyPacket === 'function') {
      window.triggerTopologyPacket(payload.sender, mySystemName);
    }
  });

  socket.on('system-notice', ({ type, systemName, timestamp }) => {
    const action = type === 'join' ? 'joined' : 'left';
    appendSystemNotice(`${systemName} ${action} the room (${timestamp}).`);
  });

  socket.on('connect_error', () => {
    connStatus.className = 'badge-inactive';
    connStatus.textContent = 'Connection Error';
    deliveryStatus.textContent = 'Server Unreachable';
  });

  socket.on('disconnect', () => {
    setConnectedUI(false);
    updateSystemsList([]);
    deliveryStatus.textContent = 'Disconnected';
  });
}
