/* ---------- Penyimpanan: tempat (rak, lemari, kontainer) dengan QR sendiri (LOK-xxx) ---------- */
const placeIcon = t => '<span class="thumb ico">' + ic(t && isToolbox(t) ? 'tool' : 'box', 28) + '</span>';
function viewTempatList() {
  if (!S.loaded && !S.tempat.length) return '<p class="empty">' + (S.loadError ? 'Data belum bisa dimuat. Cek sinyal lalu buka lagi.' : 'Memuat…') + '</p>';
  return '<input id="pq" class="field" type="search" placeholder="Cari tempat penyimpanan" value="' + esc(S.tq || '') + '" autocomplete="off" aria-label="Cari tempat" style="margin-bottom:10px">' +
    '<div class="fchips" id="tchips" role="group" aria-label="Jenis tempat"></div>' + '<p class="stats" id="tstats"></p>' + '<div id="tlist2"></div><div id="toff"></div>';
}
function placeCard(t, noOpen) {
  const sm = placeSummaryRollup(t), pills = [];
  if (!noOpen) pills.push('<span class="pill rak">' + sm.units.length + ' mesin</span>');
  if (sm.out) pills.push('<span class="pill out">' + sm.out + ' di luar</span>');
  if (sm.mats.length) pills.push('<span class="pill unk">' + sm.mats.length + ' material</span>');
  if (sm.low) pills.push('<span class="pill warn">' + sm.low + ' menipis</span>');
  if (t.off) pills.push('<span class="pill unk">' + (t.ind ? 'Sub rak' : jenisT(t)) + ' · Nonaktif</span>');
  return '<button class="jcard"' + (noOpen ? ' disabled' : ' data-action="opentempat" data-id="' + esc(t.id) + '"') + '>' + placeIcon(t) + '<span class="nm"><span class="code">' + esc(t.id) + '</span><b>' + esc(t.n) + '</b>' +
    '<small>' + (esc(t.l) || '&nbsp;') + '</small><span class="pills">' + pills.join('') + '</span></span>' + (noOpen ? '' : ic('chev', 20)) + '</button>';
}
function renderTempatList() {
  const el = $('#tlist2'); if (!el) return;
  const q = norm(S.tq || ''), list = topPlaces().filter(t => !q || norm(t.n + ' ' + t.l + ' ' + t.id).includes(q));
  const act = S.units.filter(u => !u.off), placed = act.filter(hasPlace).length;
  $('#tstats').textContent = topPlaces().length + ' tempat · ' + placed + ' mesin tersimpan · ' + (act.length - placed) + ' mesin belum punya tempat';
  // Chip jenis: Semua, Rak, Toolbox, Lainnya. Sekali ketuk, daftar berganti.
  const jf = S.tjn || 'Semua', nJ = jn => topPlaces().filter(t => jenisT(t) === jn).length;
  $('#tchips').innerHTML = ['Semua', ...JENIS_TEMPAT].map(v => '<button class="fchip" data-action="tjenis" data-f="' + v + '" aria-pressed="' + (jf === v) + '">' + v + ' · ' + (v === 'Semua' ? topPlaces().length : nJ(v)) + '</button>').join('');
  const shown = list.filter(t => jf === 'Semua' || jenisT(t) === jf);
  const kosong = { Semua: 'Belum ada tempat. Tekan Tempat baru, misalnya Rak 1 atau Toolbox 01.', Rak: 'Belum ada rak.', Toolbox: 'Belum ada toolbox. Tekan Tempat baru lalu pilih Toolbox.', Lainnya: 'Belum ada tempat lain.' };
  const rakBtn = (jf === 'Semua' || jf === 'Rak') && !S.tempat.some(t => norm(t.n) === 'rak 001') ? '<a class="dashed" style="margin-bottom:10px" href="#" data-action="rakbuat">' + ic('plus', 20) + 'Buat Rak 001 sampai Rak 050</a>' : '';
  el.innerHTML = rakBtn + (shown.length ? '<div class="jlist">' + shown.map(t => placeCard(t)).join('') + '</div>' :
    '<p class="empty">' + (q ? 'Tidak ada tempat yang cocok.' : kosong[jf]) + '</p>');
  const off = S.tempat.filter(t => t.off && !t.ind);
  const offRow = t => {
    const key = 'tdel:' + t.r, dup = T[t.id] !== t; // ID kembar: kartu tidak bisa dibuka, karena kodenya menunjuk tempat aktif lain
    return '<div class="offrow">' + placeCard(t, dup) +
      '<button class="icobtn bad" data-action="tempathapus" data-r="' + t.r + '" aria-label="Hapus permanen ' + esc(t.n) + '">' + (S.confirmDel === key ? '<small><b>Yakin?</b></small>' : ic('trash', 20)) + '</button></div>';
  };
  const pending = S.tempatUndo ? S.tempatUndo.r : 0;
  const offShow = off.filter(t => t.r !== pending);
  $('#toff').innerHTML = offShow.length ? '<button class="btn ghost small block" style="margin-top:14px" data-action="toggleoff">' + (S.showOffT ? 'Sembunyikan' : 'Lihat') + ' tempat nonaktif (' + offShow.length + ')</button>' +
    (S.showOffT ? '<p class="muted" style="font-size:13px;margin:8px 0">Tempat kosong bisa dihapus permanen. Sub raknya ikut terhapus. Ketuk tempat sampah 2 kali.</p><div class="jlist">' + offShow.map(offRow).join('') + '</div>' : '') : '';
}

function viewTempat() {
  const t = T[S.tid];
  if (!t) return '<p class="empty">' + (S.loaded ? 'Tempat tidak ditemukan.' : 'Memuat…') + '</p>';
  const isSub = !!t.ind, parent = isSub ? T[t.ind] : null, tb = isToolbox(t);
  const subs = isSub ? [] : childRaks(t.id);
  const sm = placeSummary(t.id), smAll = subs.length ? placeSummaryRollup(t) : sm, held = heldMap();
  const mrow = u => { const j = jenisOf(u), h = held.get(u.k);
    const ln = unitLine(u);
    return '<button class="trow" data-action="openunit" data-k="' + esc(u.k) + '">' + thumbHtml(u.j, 22, 'sm') + '<span class="nm"><b>' + esc(ln.a) + '</b><small class="muted">' + esc(ln.b) + '</small></span>' +
      (h ? '<span class="pill ' + (isLate(h) ? 'late' : 'out') + '">Di luar · ' + esc(h.nama) + '</span>' : u.s === 'ok' ? '<span class="pill ok">Di tempat</span>' : '<span class="pill ' + u.s + '">' + esc(u.sl) + '</span>') + '</button>'; };
  const matrow = m => '<div class="trow mat"><span class="thumb sm">' + ic('layers', 22) + '</span><button class="nm lnkbtn" data-action="openmat" data-id="' + esc(m.id) + '"><b>' + esc(m.n) + '</b>' + (isLow(m) ? '<span class="pill warn">Menipis</span>' : '') + '</button>' +
    '<button class="rnd" data-action="stokopen" data-id="' + esc(m.id) + '" data-t="Keluar" aria-label="Kurangi ' + esc(m.n) + '">−</button><span class="qty"><b>' + esc(fmtQty(m.q)) + '</b><small>' + esc(m.s) + '</small></span>' +
    '<button class="rnd" data-action="stokopen" data-id="' + esc(m.id) + '" data-t="Masuk" aria-label="Tambah ' + esc(m.n) + '">+</button></div>';
  const btns = [];
  if (!isSub && !tb) btns.push('<button class="pbtn" data-action="subrakbaru" data-id="' + esc(t.id) + '">' + ic('plus', 22) + 'Sub rak</button>');
  btns.push('<button class="pbtn" data-action="tambahke" data-id="' + esc(t.id) + '" data-tab="mesin">' + ic('plus', 22) + 'Mesin</button>');
  btns.push('<button class="pbtn" data-action="tambahke" data-id="' + esc(t.id) + '" data-tab="material">' + ic('plus', 22) + 'Material</button>');
  return (isSub ? '<button class="ulink" data-action="opentempat" data-id="' + esc(parent.id) + '" style="margin-bottom:8px">' + ic('back', 16) + esc(parent.n) + '</button>' : '') +
    (t.off ? '<p class="note warn" style="margin-bottom:10px">Tempat ini nonaktif. <button class="btn small ghost" style="display:inline-flex;min-height:36px;margin-left:6px" data-action="tempataktif" data-id="' + esc(t.id) + '">Aktifkan kembali</button>' +
      (isSub ? '' : '<button class="btn small ghost redo" style="display:inline-flex;min-height:36px;margin-left:6px" data-action="tempathapus" data-r="' + t.r + '">' + (S.confirmDel === 'tdel:' + t.r ? 'Yakin? Ketuk lagi' : 'Hapus permanen') + '</button>') + '</p>' : '') +
    (isSub ? '' : '<p class="muted" style="margin:0 0 8px;font-size:14px">Jenis: <b>' + jenisT(t) + '</b></p>') +
    '<div class="stat3"><div><b>' + smAll.units.length + '</b><small>Mesin' + (subs.length ? ' (termasuk sub rak)' : '') + '</small></div><div><b>' + smAll.mats.length + '</b><small>Jenis material</small></div><div class="' + (smAll.low ? 'lowc' : '') + '"><b>' + smAll.low + '</b><small>Menipis</small></div></div>' +
    '<div class="two" style="margin:10px 0"><a class="btn ghost small" href="label.html?kode=' + esc(t.id) + '">' + ic('print', 20) + 'Cetak QR tempat</a><button class="btn ghost small" data-action="tempatedit" data-id="' + esc(t.id) + '">' + ic('edit', 20) + (isSub ? 'Ubah nama' : 'Ubah nama/jenis') + '</button></div>' +
    (isSub || tb ? '' : '<h2 class="h2" style="margin-top:6px">Sub rak</h2>' + (subs.length ? '<div class="jlist">' + subs.map(t => placeCard(t)).join('') + '</div>' : '<p class="muted">Belum ada sub rak.</p>')) +
    '<h2 class="h2" style="margin-top:6px">Mesin' + (isSub ? '' : tb ? ' di toolbox ini' : jenisT(t) === 'Rak' ? ' di rak ini' : ' di sini') + '</h2>' + (sm.units.length ? '<div class="tbox">' + sm.units.sort((a, b) => byName(jenisOf(a).n, jenisOf(b).n) || (Number(a.u) || 0) - (Number(b.u) || 0) || a.k.localeCompare(b.k)).map(mrow).join('') + '</div>' : '<p class="muted">Belum ada mesin di sini.</p>') +
    '<h2 class="h2">Material · stok</h2>' + (sm.mats.length ? '<div class="tbox">' + sm.mats.sort((a, b) => byName(a.n, b.n)).map(matrow).join('') + '</div>' : '<p class="muted">Belum ada material di sini.</p>') +
    '<div class="pbar' + (btns.length > 1 ? ' pbar3' : '') + '">' + btns.join('') + '</div>';
}

/* ---------- Tambah mesin / material ke tempat ---------- */
function viewTambahTempat() {
  const t = T[S.tid];
  if (!t) return '<p class="empty">' + (S.loaded ? 'Tempat tidak ditemukan.' : 'Memuat…') + '</p>';
  const f = S.form || (S.form = { tab: 'mesin', q: '', filt: 'belum', sel: [], selM: [] });
  const tabs = [['mesin', 'Mesin/Alat'], ['material', 'Material']].map(([k, l]) => '<button role="tab" data-action="atab" data-t="' + k + '" aria-selected="' + (f.tab === k) + '">' + l + '</button>').join('');
  return '<div class="utabs" role="tablist">' + tabs + '</div>' +
    '<div class="two1"><input id="aq" class="field" type="search" placeholder="' + (f.tab === 'mesin' ? 'Cari mesin atau kode' : 'Cari material') + '" value="' + esc(f.q) + '" autocomplete="off" aria-label="Cari">' +
    (f.tab === 'mesin' ? '<button class="btn ghost small" data-action="ascan">' + ic('qr', 20) + 'Scan</button>' : '') + '</div>' +
    '<div class="fchips" id="achips"></div><div id="alist"></div><p class="muted" style="font-size:13px;margin:8px 0 0">Satu mesin hanya punya satu tempat. Pemindahan tercatat di Log Perubahan.</p>' +
    '<div class="pbar two" id="abar"></div>';
}
function renderTambahTempat() {
  const f = S.form, t = T[S.tid]; if (!f || !t || !$('#alist')) return;
  const q = norm(f.q), isM = f.tab === 'material';
  const items = isM ? allMaterial().filter(m => !m.off) : S.units.filter(u => !u.off);
  const unplaced = x => isM ? !x.loc || !T[x.loc] : !hasPlace(x);
  const nBelum = items.filter(unplaced).length;
  $('#achips').innerHTML = [['belum', 'Belum punya tempat · ' + nBelum], ['semua', isM ? 'Semua material' : 'Semua mesin']].map(([v, l]) => '<button class="fchip" data-action="afilt" data-f="' + v + '" aria-pressed="' + (f.filt === v) + '">' + l + '</button>').join('');
  const sel = isM ? f.selM : f.sel;
  let rows = items.filter(x => (f.filt === 'semua' || unplaced(x) || sel.includes(isM ? x.id : x.k)) && (!q || norm(isM ? [x.n, x.b, x.c, x.id].join(' ') : [jenisOf(x).n, jenisOf(x).b, jenisOf(x).m, x.k].join(' ')).includes(q)));
  rows = rows.sort((a, b) => isM ? byName(a.n, b.n) : byName(jenisOf(a).n, jenisOf(b).n) || a.k.localeCompare(b.k)).slice(0, 300);
  $('#alist').innerHTML = rows.length ? '<div class="tbox">' + rows.map(x => {
    const id = isM ? x.id : x.k, on = sel.includes(id), cur = isM ? x.loc : x.loc, other = cur && cur !== t.id && T[cur] ? T[cur].n : '';
    return '<button class="selrow' + (on ? ' on' : '') + '" data-action="' + (isM ? 'selmat' : 'selunit') + '" data-k="' + esc(id) + '" aria-pressed="' + on + '"><span class="cb">' + (on ? ic('check', 18) : '') + '</span>' +
      (isM ? '<span class="thumb sm">' + ic('layers', 22) + '</span>' : thumbHtml(x.j, 22, 'sm')) +
      '<span class="nm"><span class="code">' + esc(id) + '</span><b>' + esc(isM ? x.n : jenisOf(x).n + ' · Unit ' + x.u) + '</b>' +
      (cur === t.id ? '<small>Sudah di ' + esc(t.n) + '.</small>' : other ? '<small class="warnt">Sekarang di ' + esc(other) + '. Akan dipindah.</small>' : '') + '</span></button>';
  }).join('') + '</div>' : '<p class="empty">' + (f.filt === 'belum' ? 'Semua sudah punya tempat. Pilih "Semua" untuk memindahkan.' : 'Tidak ada yang cocok.') + '</p>';
  const nU = f.sel.length, nM = f.selM.length, n = nU + nM;
  $('#abar').innerHTML = '<button class="no" data-action="back">Batal</button><button class="yes" data-action="asave"' + (n ? '' : ' disabled') + '>' +
    (n ? 'Simpan ' + [nU ? nU + ' mesin' : '', nM ? nM + ' material' : ''].filter(Boolean).join(' dan ') + ' ke ' + esc(t.n) : 'Pilih dulu') + '</button>';
}
function saveTambahTempat() {
  const f = S.form, t = T[S.tid]; if (!f || !t || !(f.sel.length + f.selM.length)) return;
  callEdit('setTempat', { tempat: t.id, kodes: f.sel, mats: f.selM }, r => 'Disimpan ke ' + t.n + ': ' + r.units + ' mesin dipindah' + (r.mats ? ', ' + r.mats + ' material' : '') + '.');
}

/* ---------- tempat baru / ubah tempat ---------- */
function viewTempatForm() {
  const t = S.tid ? T[S.tid] : null;
  if (S.tid && !t) return '<p class="empty">' + (S.loaded ? 'Tempat tidak ditemukan.' : 'Memuat…') + '</p>';
  const induk = !t && S.form && S.form.induk ? T[S.form.induk] : null;
  const isSub = t ? !!t.ind : !!induk;
  const lokasi = [...new Set(S.tempat.map(x => x.l).filter(Boolean))].sort(byName);
  return '<div class="stack"><section class="card"><h3>' + (t ? t.id : (isSub ? 'Sub rak baru' : 'Tempat baru')) + '</h3><div class="stack">' +
    (induk ? '<p class="note info">Di dalam ' + esc(induk.n) + '.</p>' : '') +
    '<p class="note info">' + (t ? 'Kode ' + esc(t.id) + ' tidak berubah, jadi QR yang sudah dicetak tetap berlaku.' : (isSub ? 'Kode sub rak dibuat otomatis dari kode rak ini (contoh ' + esc(induk.id) + '-A). Setelah disimpan, QR sub rak bisa dicetak.' : 'Kode LOK dibuat otomatis. Setelah disimpan, QR tempat bisa dicetak.')) + '</p>' +
    (isSub ? '' : '<div><span class="lbl">Jenis</span><div class="kseg jseg" id="pjenis" role="group" aria-label="Jenis tempat">' +
      JENIS_TEMPAT.map(j => '<button type="button" data-action="jpick" data-v="' + j + '" aria-pressed="' + (t ? jenisT(t) === j : (S.form && S.form.jn) === j) + '">' + j + '</button>').join('') + '</div>' +
      '<small class="muted" style="font-size:13px">Toolbox tidak punya sub rak. Ketuk toolbox langsung tampil daftar mesin.</small></div>') +
    fld('pnama', isSub ? 'Nama sub rak' : 'Nama tempat', t ? t.n : '', { ph: isSub ? 'contoh: Tingkat 1' : 'contoh: Rak 1, Toolbox 02' }) +
    fld('plokasi', 'Lokasi (boleh kosong)', t ? t.l : '', { ph: 'contoh: Gudang A', list: 'lokasiList' }) + '<datalist id="lokasiList">' + lokasi.map(l => '<option value="' + esc(l) + '">').join('') + '</datalist>' +
    '<button class="btn" data-action="tempatsave">Simpan</button></div></section>' +
    (t ? '<section class="card"><h3>' + (t.off ? 'Tempat nonaktif' : 'Nonaktifkan tempat') + '</h3>' + (t.off ? '<button class="btn ghost" data-action="tempataktif" data-id="' + esc(t.id) + '">Aktifkan kembali</button>' :
      '<p class="muted" style="margin:0 0 10px;font-size:15px">Untuk tempat yang sudah tidak dipakai. Hanya bisa kalau tempat ini sudah kosong. Kodenya tidak dipakai ulang.</p><button class="btn ghost redo" data-action="tempatoff" data-id="' + esc(t.id) + '" data-confirm="Ya, nonaktifkan">Nonaktifkan</button>') + '</section>' : '') + '</div>';
}
function saveTempat() {
  const n = clean(val('pnama')), l = clean(val('plokasi'));
  if (!n) { toast('Isi nama tempat.'); return; }
  const t = S.tid ? T[S.tid] : null, isSub = t ? !!t.ind : !!(S.form && S.form.induk), jenis = isSub ? '' : ksegVal('pjenis');
  if (!isSub && !jenis) { toast('Pilih jenis: Rak, Toolbox, atau Lainnya.'); return; }
  if (S.tid) callEdit('editTempat', { id: S.tid, nama: n, lokasi: l, jenis: isSub ? undefined : jenis }, r => r.changed ? 'Tempat diubah.' : 'Tidak ada yang berubah.');
  else {
    const induk = (S.form && S.form.induk) || '';
    callEdit('addTempat', { nama: n, lokasi: l, induk, jenis }, r => (induk ? 'Sub rak dibuat: ' : 'Tempat dibuat: ') + r.id, r => go('tempat', { tid: r.id, replace: true }));
  }
}

/* ---------- hapus permanen tempat nonaktif: 2 ketukan, lalu 10 detik URUNGKAN, baru dikirim ---------- */
function tempatHapusMulai(r) {
  const t = S.tempat.find(x => x.r === r && x.off);
  if (!t) { toast('Tempat tidak ditemukan. Muat ulang data.'); return; }
  const isi = !T[t.id] || T[t.id] === t ? [t.id, ...S.tempat.filter(x => x.ind === t.id).map(x => x.id)] : [];
  const nu = S.units.filter(u => isi.includes(u.loc)).length, nm = allMaterial().filter(m => isi.includes(m.loc)).length;
  if (nu || nm) { toast('Tidak bisa dihapus. Masih ada ' + nu + ' mesin dan ' + nm + ' material di sini.'); return; }
  ensureMe(() => {
    const nSub = isi.length ? isi.length - 1 : 0;
    undoMulai({ label: t.n + (nSub ? ' + ' + nSub + ' sub rak' : ''), r,
      commit: () => callEdit('hapusTempat', { id: t.id, baris: t.r, nama: t.n }, j => 'Dihapus permanen: ' + t.n + (j.sub ? ' dan ' + j.sub + ' sub rak.' : '.'), () => { if (S.view === 'tempat') go('tempatlist', { root: true }); else render(); }),
      batal: () => { toast('Dibatalkan.'); render(); } }, 'tempatUndo');
    if (S.view === 'tempat') go('tempatlist', { root: true }); else renderTempatList();
  });
}
