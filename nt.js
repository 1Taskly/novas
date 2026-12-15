// Clean address bar: show /signup instead of /signup.html, and / instead of /index.html.
(function () { var p = location.pathname; if (/\.html$/.test(p) && p.indexOf('/join/') < 0) { try { var c = p.replace(/index\.html$/, '').replace(/\.html$/, ''); history.replaceState(null, '', (c || '/') + location.search + location.hash); } catch (e) {} } })();
(function () {
  var cfg = window.NT_CONFIG || {};
  window.sb = window.supabase.createClient(cfg.url, cfg.anonKey);

  var ACT = {
    movies: { icon: '🎬', label: 'Movies', blurb: 'Watch the same film, side by side', img: 'images/card-movie.jpg' },
    games: { icon: '🎮', label: 'Games', blurb: 'Playful games for two', img: 'images/card-games.jpg' },
    questions: { icon: '💬', label: 'Questions', blurb: 'Cards that go a little deeper', img: 'images/card-questions.jpg' },
    talk: { icon: '🎙', label: 'Just talk', blurb: 'Voice and video, nothing else', img: 'images/card-video.jpg' }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var toastTimer;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 4200);
  }

  function configured() {
    return cfg.url && cfg.anonKey && cfg.url.indexOf('YOUR-PROJECT') === -1 && cfg.anonKey.indexOf('YOUR-ANON') === -1;
  }

  function errMsg(err) {
    var m = (err && err.message) || '';
    if (m.indexOf('invalid_invite') > -1) return "This invitation isn't valid anymore. It may already have been used or it has expired.";
    if (m.indexOf('own_invite') > -1) return "That's your own invitation. Send it to the person you want to meet.";
    if (m.indexOf('too_many_pending') > -1) return 'You already have 5 open invitations. Cancel one, or wait until one is used or expires.';
    if (m.indexOf('not_authenticated') > -1) return 'Please log in again.';
    if (m.indexOf('bad_remote_id') > -1) return "That ID doesn't look right. It is a number with 9 or 10 digits, shown on the TeamViewer main screen.";
    if (m.indexOf('bad_remote_password') > -1) return 'That password is too long.';
    return m || 'Something went wrong. Please try again.';
  }

  function resizeImage(file, max) {
    max = max || 640;
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('Could not process the photo.')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Could not read that photo.')); };
      img.src = url;
    });
  }

  async function faceCrop(file, size) {
    var url = URL.createObjectURL(file);
    var img = await new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('Could not read that photo.')); }; i.src = url; });
    var w = img.width, h = img.height, side = Math.min(w, h), cx = w / 2, cy = h > w ? h * 0.3 : h / 2;
    try {
      if ('FaceDetector' in window) {
        var f = await new window.FaceDetector({ fastMode: true, maxDetectedFaces: 1 }).detect(img);
        if (f && f[0]) { var b = f[0].boundingBox; cx = b.x + b.width / 2; cy = b.y + b.height / 2; side = Math.min(Math.max(b.width, b.height) * 2.6, Math.min(w, h)); }
      }
    } catch (e) {}
    var sx = Math.max(0, Math.min(w - side, cx - side / 2)), sy = Math.max(0, Math.min(h - side, cy - side / 2));
    var c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, size, size); URL.revokeObjectURL(url);
    return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('Could not process the photo.')); }, 'image/jpeg', 0.88); });
  }
  async function uploadAvatar(file, uid) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) throw new Error('Please choose an image file.');
    var blob = await faceCrop(file, 640);
    var path = uid + '/avatar.jpg';
    var up = await sb.storage.from('avatars').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
    if (up.error) throw up.error;
    var url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl + '?v=' + Date.now();
    var upd = await sb.from('profiles').update({ avatar_url: url }).eq('id', uid);
    if (upd.error) throw upd.error;
    return url;
  }

  function avatarEl(profile, cls) {
    var wrap = document.createElement('div');
    wrap.className = 'av ' + (cls || '');
    if (profile && profile.avatar_url) {
      var i = document.createElement('img'); i.src = profile.avatar_url; i.alt = ''; i.loading = 'lazy';
      i.onerror = function () { wrap.textContent = ((profile.full_name || '?').trim()[0] || '?').toUpperCase(); i.remove(); };
      wrap.appendChild(i);
    } else {
      wrap.textContent = ((profile && profile.full_name || '?').trim()[0] || '?').toUpperCase();
    }
    return wrap;
  }

  async function requireSession() {
    var r = await sb.auth.getSession();
    if (!r.data.session) { location.replace('/'); return null; }
    return r.data.session;
  }

  // ----- "Get ready" setup (camera, microphone, screen sharing) -----
  function screenCapable() { return !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia); }
  async function setupState(uid) {
    var r = await sb.from('onboarding_progress').select('*').eq('user_id', uid).maybeSingle();
    return { row: r.data || null, error: r.error || null };
  }
  async function saveSetup(user, patch) {
    patch = Object.assign({ user_id: user.id, email: user.email, device: device(), updated_at: new Date().toISOString() }, patch);
    var r = await sb.from('onboarding_progress').upsert(patch);
    if (r.error) throw new Error('Could not save your progress. Run sql/upgrade-6-setup.sql in the Supabase SQL editor first.');
  }
  // ----- TeamViewer ID + password shared inside NodeTray -----
  function cleanRemoteId(v) { return String(v || '').replace(/\D/g, ''); }
  function fmtRemoteId(v) { return cleanRemoteId(v).replace(/(\d{3})(?=\d)/g, '$1 '); }
  async function shareRemote(id, pw) {
    var r = await sb.rpc('share_remote', { p_id: id, p_password: pw || '' });
    if (r.error) {
      var m = r.error.message || '';
      if (/schema cache|does not exist|Could not find/i.test(m)) throw new Error('Could not share your details. Run sql/upgrade-7-remote-access.sql in the Supabase SQL editor first.');
      throw new Error(errMsg(r.error));
    }
  }
  async function myRemote(uid) { var r = await sb.from('remote_access').select('remote_id,remote_password,updated_at').eq('user_id', uid).maybeSingle(); return r.error ? null : r.data; }
  async function partnerRemote(roomId) { var r = await sb.rpc('partner_remote', { p_room: roomId }); return r.error ? null : r.data; }
  // The latest space this person joined by invitation (they are the guest), plus who invited them.
  async function guestRoom(uid) {
    var r = await sb.from('rooms').select('id,host_id').eq('guest_id', uid).order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (r.error || !r.data) return null;
    var p = await sb.from('profiles').select('full_name').eq('id', r.data.host_id).maybeSingle();
    return { room_id: r.data.id, host_name: ((p.data && p.data.full_name) || '').split(' ')[0] || 'your date' };
  }
  // Any phone or tablet, whatever the brand (Android, iPhone, iPad, Windows Phone, ...).
  function isMobile() {
    var u = navigator.userAgent || '', ch = navigator.userAgentData && navigator.userAgentData.mobile;
    return !!ch || /Android|iPhone|iPad|iPod|Mobile|Windows Phone|IEMobile|Opera Mini|BlackBerry|webOS|Silk|Kindle/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
  }
  function here() { return location.pathname.split('/').pop() + location.search; }

  // Everything a person must have done before using the app: payment (only while switched on) and the setup check.
  async function requireCard(session) {
    if (cfg.paymentRequired !== false) {
      if (testMode()) {
        var ts = await testSub(session.user.id);
        if (!(ts && (ts.status === 'trialing' || ts.status === 'active'))) { location.replace('checkout?next=' + encodeURIComponent(here())); return false; }
      } else {
        var r = await sb.from('billing').select('subscription_status').eq('user_id', session.user.id).maybeSingle();
        var s = r.data && r.data.subscription_status;
        if (!(s === 'trialing' || s === 'active')) { location.replace('checkout?next=' + encodeURIComponent(here())); return false; }
      }
    }
    if (cfg.setupRequired !== false) {
      var st = await setupState(session.user.id);
      if (st.error) return true;   // table missing: do not lock everyone out. admin explains what to run.
      if (!(st.row && st.row.completed_at)) { location.replace('setup?next=' + encodeURIComponent(here())); return false; }
      // Invited people must also have shared their TeamViewer ID before they can go on.
      var gr = await guestRoom(session.user.id);
      if (gr && !(await myRemote(session.user.id))) { location.replace('setup?next=' + encodeURIComponent(here())); return false; }
    }
    return true;
  }
  // Retired: dates are no longer charged individually (membership is a monthly subscription).
  async function billDate() { return null; }

  async function signOut() { await sb.auth.signOut(); location.replace('/'); }

  function codeFromInput(v) {
    v = String(v || '').trim();
    var m = v.match(/[?&]c=([A-Za-z0-9]+)/) || v.match(/\/join\/([A-Za-z0-9-]+)/);
    return (m ? m[1] : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function fmtCode(c) { return String(c).replace(/(.{4})(?=.)/g, '$1-'); }


  function actCards(box, sel, onPick) {
    box.innerHTML = '';
    Object.keys(ACT).forEach(function (k) {
      var a = ACT[k], b = document.createElement('button');
      b.type = 'button'; b.className = 'actcard'; b.style.setProperty('--img', 'url(' + a.img + ')');
      b.setAttribute('aria-pressed', k === sel ? 'true' : 'false');
      b.innerHTML = '<span class="ac-t">' + a.label + '</span><span class="ac-s">' + a.blurb + '</span>';
      b.onclick = function () { box.querySelectorAll('.actcard').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); onPick(k); };
      box.appendChild(b);
    });
  }
  // If a photo was chosen before the person could log in (email confirmation), keep it and upload at first login.
  async function stashAvatar(file, email) {
    try {
      var b = await resizeImage(file, 640);
      await new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { try { localStorage.setItem('nt_pending_avatar', JSON.stringify({ e: String(email || '').toLowerCase(), d: fr.result })); } catch (e) {} res(); }; fr.readAsDataURL(b); });
    } catch (e) {}
  }
  async function flushAvatar(uid, email) {
    var raw = null; try { raw = localStorage.getItem('nt_pending_avatar'); } catch (e) {}
    if (!raw) return null;
    var p = JSON.parse(raw); if (p.e !== String(email || '').toLowerCase()) return null;
    var blob = await (await fetch(p.d)).blob();
    var url = await uploadAvatar(new File([blob], 'a.jpg', { type: 'image/jpeg' }), uid);
    localStorage.removeItem('nt_pending_avatar'); return url;
  }
  async function afterJoin(roomId){var d=await sb.from('dates').select('id,scheduled_for').eq('room_id',roomId).order('created_at',{ascending:false}).limit(1).maybeSingle();return d.data&&!d.data.scheduled_for?'date?id='+d.data.id:'room?id='+encodeURIComponent(roomId);}

  // ===== ACTIVITY RECORD + TEST MODE (config.js: testMode:true) =====
  // Everything a person does (sign-up, login, payment page, card tries, declines, trial, charges) is written to Supabase
  // (table activity_log), so admin shows it from any device. Run sql/upgrade-5-test-console.sql once.
  // Only card brand + last 4 digits are ever recorded. The full card number is never stored or sent anywhere.
  function testMode() { return !!cfg.testMode; }
  function device() {
    var u = navigator.userAgent || '', os = /iPhone|iPad|iPod/.test(u) ? 'iPhone/iPad' : /Android/.test(u) ? 'Android' : /Mac OS X/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : 'Other';
    var br = /EdgA?\//.test(u) ? 'Edge' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /(CriOS|Chrome)\//.test(u) ? 'Chrome' : /(FxiOS|Firefox)\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Browser';
    return os + ' \u00b7 ' + br;
  }
  async function track(event, detail, user) {
    try {
      var u = user;
      if (!u) { var s = await sb.auth.getSession(); u = s.data.session && s.data.session.user; }
      await sb.from('activity_log').insert({ user_id: u ? u.id : null, email: u ? u.email : ((detail && detail.email) || null), event: event, detail: detail || null, user_agent: device() + ' | ' + String(navigator.userAgent || '').slice(0, 160) });
    } catch (e) {}
  }
  async function testSub(uid) {
    var r = await sb.from('test_subscriptions').select('*').eq('user_id', uid).maybeSingle();
    var s = r.data; if (!s) return null;
    if (s.status === 'trialing' && s.trial_end && Date.now() >= Date.parse(s.trial_end)) {
      var now = new Date().toISOString();
      var u = await sb.from('test_subscriptions').update({ status: 'active', charges: (s.charges || 0) + 1, last_charge: now, updated_at: now }).eq('user_id', uid).eq('status', 'trialing').select().maybeSingle();
      if (u.data) { s = u.data; track('trial_ended_charged', { amount: 4.99, currency: 'EUR', card: s.brand + ' ' + s.last4 }, { id: uid, email: s.email }); }
    }
    return s;
  }
  async function testSave(user, info) {
    var trialEnd = new Date(Date.now() + 3 * 864e5).toISOString(), now = new Date().toISOString();
    var r = await sb.from('test_subscriptions').upsert({ user_id: user.id, email: user.email, full_name: info.name, brand: info.brand || 'card', last4: info.last4, status: 'trialing', trial_end: trialEnd, charges: 0, last_charge: null, address: info.address, updated_at: now });
    if (r.error) throw new Error('Could not save the payment record. Run sql/upgrade-5-test-console.sql in the Supabase SQL editor first.');
    track('trial_started', { card: (info.brand || 'card') + ' ' + info.last4, trial_end: trialEnd, address_country: info.address && info.address.country }, user);
  }

  window.NT = { isMobile: isMobile, cleanRemoteId: cleanRemoteId, fmtRemoteId: fmtRemoteId, shareRemote: shareRemote, myRemote: myRemote, partnerRemote: partnerRemote, guestRoom: guestRoom, testMode: testMode, testSub: testSub, testSave: testSave, track: track, device: device, requireCard: requireCard, setupState: setupState, saveSetup: saveSetup, screenCapable: screenCapable, billDate: billDate, afterJoin: afterJoin, actCards: actCards, stashAvatar: stashAvatar, flushAvatar: flushAvatar, ACT: ACT, esc: esc, toast: toast, configured: configured, errMsg: errMsg, resizeImage: resizeImage,
    uploadAvatar: uploadAvatar, avatarEl: avatarEl, requireSession: requireSession, signOut: signOut,
    codeFromInput: codeFromInput, fmtCode: fmtCode };
})();
