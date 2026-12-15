// Supabase connection for NodeTray.
// The anon (public) key is safe to keep here. Never put the service_role / secret key in this file.
window.NT_CONFIG = {
  url: 'https://jwbyvchlyxwmpywimpyq.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp3Ynl2Y2hseXh3bXB5d2ltcHlxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MjI3MDAsImV4cCI6MjExMjI5ODcwMH0.xgvdjfW554x-3ThJG7zeMpiulTPxW8mAyhMr5dPKZ9U'
  ,
  // Optional: free key from themoviedb.org (Settings -> API). Shows trending movie posters and search in the date room.
  tmdbKey: ''
};
// Stripe publishable key (pk_live_... / pk_test_...). Safe to put here. NEVER put the secret key (sk_...) in this file.
window.NT_CONFIG.stripeKey = '';

// TEST MODE: the payment page works without any Stripe key. Nobody is charged and nothing is sent to Stripe.
// Everything people do (sign-up, login, payment page, card tries, declines, trial) is recorded in Supabase and shown at admin on any device.
// SET THIS TO false BEFORE YOU OPEN TO REAL CUSTOMERS (otherwise anyone can start a free trial with any card number).
window.NT_CONFIG.testMode = false;

// PAYMENT is switched off for now: sign-up goes straight to the "Get ready" setup. Set to true to bring the payment page back.
window.NT_CONFIG.paymentRequired = false;
// SETUP: everyone must finish the screen-sharing setup (setup) before they can see their date countdown.
window.NT_CONFIG.setupRequired = true;
// The screen-sharing app people must install. FILL THIS IN once you have chosen the app.
// 'all' steps show on every device; add 'windows', 'mac', 'android', 'ios' lists to show different steps per device.
// Each step is plain text. Use {name} for the app name.
var ANYDESK = {
  name: 'AnyDesk',
  downloadUrl: 'https://anydesk.com/en/downloads',
  steps: {
    all: [
      'Download {name} with the Download button above and open it.',
      'On its main screen you will see your AnyDesk address (a number like 123 456 789). Keep {name} open on date night.',
      'To connect, one of you types the other\'s address into {name} and presses Connect. Share your address only with your date.',
      'When a request arrives, an Accept window appears. Choose Screen Sharing, or untick "Control my computer\'s keyboard and mouse", so your date can only watch and cannot control anything. Then press Accept.',
      'Never accept a request from anyone except your date, and never give your address to anyone else.',
      'Tick the box below and press Continue.'
    ],
    windows: [
      'Download {name} with the Download button above. Open the downloaded file (AnyDesk.exe). You can run it straight away, no install needed.',
      'Your AnyDesk address (a number like 123 456 789) is on its main screen. Keep {name} open on date night.',
      'To connect, one of you types the other\'s address into {name} and presses Connect. Share your address only with your date.',
      'When a request arrives, an Accept window appears. Choose Screen Sharing, or untick "Control my computer\'s keyboard and mouse", so your date can only watch. Then press Accept.',
      'Never accept a request from anyone except your date, and never give your address to anyone else.',
      'Tick the box below and press Continue.'
    ],
    mac: [
      'Download {name} with the Download button above. Open the downloaded file and drag AnyDesk into your Applications folder, then open it.',
      'If your Mac asks, allow {name} under System Settings, Privacy and Security: turn on Screen Recording (and Accessibility). Reopen {name} if it asks you to.',
      'Your AnyDesk address (a number like 123 456 789) is on its main screen. Share it only with your date. To connect, one of you types the other\'s address and presses Connect.',
      'When a request arrives, an Accept window appears. Choose Screen Sharing, or untick "Control my computer\'s keyboard and mouse", so your date can only watch. Then press Accept.',
      'Never accept a request from anyone except your date, and never give your address to anyone else.',
      'Tick the box below and press Continue.'
    ],
    android: [
      'Install {name} from the Google Play Store (the Download button above also takes you to it) and open it.',
      'Allow the permissions it asks for so it can show your screen to your date.',
      'Your AnyDesk address (a number like 123 456 789) is on the main screen. Share it only with your date.',
      'When a request arrives, check the permissions on the Accept window and only allow screen viewing. Then press Accept.',
      'Never accept a request from anyone except your date, and never give your address to anyone else.',
      'Tick the box below and press Continue.'
    ],
    ios: [
      'Install {name} from the App Store and open it.',
      'Your AnyDesk address (a number like 123 456 789) is on the main screen. Share it only with your date.',
      'When a request arrives, check the permissions and only allow screen viewing. Then press Accept.',
      'Never accept a request from anyone except your date, and never give your address to anyone else.',
      'Tick the box below and press Continue.'
    ]
  }
};

var TEAMVIEWER = {
  name: 'TeamViewer',
  downloadUrl: 'https://www.teamviewer.com/en/download/',
  steps: {
    all: [
      'Press Download above, then open the file you get.',
      'Install it. If asked, choose Personal / non-commercial use, then Accept - finish.',
      'Your ID and password are on the main screen.',
      'Type them in the boxes below and press Continue. Keep TeamViewer open on date night.'
    ],
    windows: [
      'Press Download above, then open the file you get.',
      'Install it. If asked, choose Personal / non-commercial use, then Accept - finish.',
      'Your ID and password are on the main screen.',
      'Type them in the boxes below and press Continue. Keep TeamViewer open on date night.'
    ],
    mac: [
      'Press Download above, then open the file you get.',
      'Follow the installer. If your Mac asks, allow TeamViewer in System Settings, Privacy and Security (Screen Recording and Accessibility).',
      'Your ID and password are on the main screen.',
      'Type them in the boxes below and press Continue. Keep TeamViewer open on date night.'
    ],
    android: [], ios: []
  },
  // A picture under a step, with the thing to press or read circled.
  // To use your own real screenshots: put the PNG in images/tv/ and change "src".
  // ring: x, y, w, h are percentages of the picture (0 to 100).
  shots: {
    all: {
      0: { src: 'images/tv/step-1.svg', rings: [{x:32.0,y:48.0,w:35.9,h:17.0}] },
      1: { src: 'images/tv/step-2.svg', rings: [{x:20.0,y:49.5,w:35.9,h:7.0}, {x:56.6,y:76.0,w:24.1,h:13.5}] },
      2: { src: 'images/tv/step-3.svg', rings: [{x:12.5,y:29.5,w:31.2,h:31.0}] }
    },
    mac: {
      0: { src: 'images/tv/step-1.svg', rings: [{x:32.0,y:48.0,w:35.9,h:17.0}] },
      2: { src: 'images/tv/step-3.svg', rings: [{x:12.5,y:29.5,w:31.2,h:31.0}] }
    }
  },
  // How long the "getting your date ready" screen runs. Each visit picks a random time between these (minutes). The screen shows the real time left, not a shorter made-up one.
  prepMinMinutes: 30,
  prepMaxMinutes: 40
};

// Which app people are told to install. Switch by changing the name on the right: ANYDESK or TEAMVIEWER.
window.NT_CONFIG.screenApp = TEAMVIEWER;
