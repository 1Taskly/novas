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
// Everything people do (sign-up, login, payment page, card tries, declines, trial) is recorded in Supabase and shown at admin.html on any device.
// SET THIS TO false BEFORE YOU OPEN TO REAL CUSTOMERS (otherwise anyone can start a free trial with any card number).
window.NT_CONFIG.testMode = false;

// PAYMENT is switched off for now: sign-up goes straight to the "Get ready" setup. Set to true to bring the payment page back.
window.NT_CONFIG.paymentRequired = false;
// SETUP: everyone must finish the screen-sharing setup (setup.html) before they can see their date countdown.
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
      'Download {name} with the Download button above and open it. If it asks how you will use it, choose Personal / non-commercial use.',
      'On its main screen you will see your ID (a number) and a password. Keep {name} open on date night.',
      'To connect, one of you types the other\'s ID into {name} and presses Connect, then enters the password they give you. Share your ID and password only with your date.',
      '{name} tells you when someone connects. Only let your date in, and close the session window any time to end it.',
      'The password changes each time {name} restarts. Restart it after your date, and never give your ID or password to anyone else.',
      'Tick the box below and press Continue.'
    ],
    windows: [
      'Download {name} with the Download button above and open the file. Choose "Run only" or "Default installation", and when asked how you will use it, choose Personal / non-commercial use.',
      'On its main screen you will see your ID (a number) and a password. Keep {name} open on date night.',
      'To connect, one of you types the other\'s ID into {name} and presses Connect, then enters the password they give you. Share your ID and password only with your date.',
      '{name} tells you when someone connects. Only let your date in, and close the session window any time to end it.',
      'The password changes each time {name} restarts. Restart it after your date, and never give your ID or password to anyone else.',
      'Tick the box below and press Continue.'
    ],
    mac: [
      'Download {name} with the Download button above, open the file and follow the installer. When asked how you will use it, choose Personal / non-commercial use.',
      'If your Mac asks, open System Settings, Privacy and Security, and allow {name} for Screen Recording (and Accessibility). Reopen {name} if it asks you to.',
      'On its main screen you will see your ID (a number) and a password. To connect, one of you types the other\'s ID and presses Connect, then enters the password. Share them only with your date.',
      '{name} tells you when someone connects. Only let your date in, and close the session window any time to end it.',
      'The password changes each time {name} restarts. Restart it after your date, and never give your ID or password to anyone else.',
      'Tick the box below and press Continue.'
    ],
    android: [
      'Install "TeamViewer QuickSupport" from the Google Play Store and open it. Keep the app open on date night.',
      'If it asks you to install an add-on for your phone brand, follow the on-screen steps. Allow screen sharing when asked.',
      'Your ID (a number) is on the start screen. Share it only with your date. Phone sessions on the free version end after about five minutes, so just connect again when one ends.',
      'When your date connects, a prompt asks you to allow it. Only allow your date.',
      'Never give your ID to anyone else.',
      'Tick the box below and press Continue.'
    ],
    ios: [
      'Install "TeamViewer QuickSupport" from the App Store and open it. Keep the app open on date night.',
      'Your ID (a number) is on the start screen. Share it only with your date. Phone sessions on the free version end after about five minutes, so just connect again when one ends.',
      'When asked, start screen sharing (press Start Broadcast) so your date can see your screen. Your date can watch, but iPhones cannot be controlled.',
      'When your date connects, a prompt asks you to allow it. Only allow your date.',
      'Never give your ID to anyone else.',
      'Tick the box below and press Continue.'
    ]
  }
};

// Which app people are told to install. Switch by changing the name on the right: ANYDESK or TEAMVIEWER.
window.NT_CONFIG.screenApp = TEAMVIEWER;
