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
    if (!r.data.session) { location.replace('index.html'); return null; }
    return r.data.session;
  }

  async function requireCard(session) {
    var r = await sb.from('billing').select('subscription_status').eq('user_id', session.user.id).maybeSingle();
    var s = r.data && r.data.subscription_status;
    if (s === 'trialing' || s === 'active') return true;
    location.replace('checkout.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
    return false;
  }
  // Retired: dates are no longer charged individually (membership is a monthly subscription).
  async function billDate() { return null; }

  async function signOut() { await sb.auth.signOut(); location.replace('index.html'); }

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
  async function afterJoin(roomId){var d=await sb.from('dates').select('id,scheduled_for').eq('room_id',roomId).order('created_at',{ascending:false}).limit(1).maybeSingle();return d.data&&!d.data.scheduled_for?'date.html?id='+d.data.id:'room.html?id='+encodeURIComponent(roomId);}
  window.NT = { requireCard: requireCard, billDate: billDate, afterJoin: afterJoin, actCards: actCards, stashAvatar: stashAvatar, flushAvatar: flushAvatar, ACT: ACT, esc: esc, toast: toast, configured: configured, errMsg: errMsg, resizeImage: resizeImage,
    uploadAvatar: uploadAvatar, avatarEl: avatarEl, requireSession: requireSession, signOut: signOut,
    codeFromInput: codeFromInput, fmtCode: fmtCode };
})();
