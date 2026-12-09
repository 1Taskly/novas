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
