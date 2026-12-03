import { chatChapters } from '../../data/chatcat/index.js';
import { bab3NudgeConfig } from '../../data/bab3-scenes.js';
import { compile } from '../chatcat/script.js';
import { stickerSvg, selfiePhotoHtml, taskPhotoHtml, keychainPhotoHtml, notePhotoHtml } from '../chatcat/stickers.js';
import { loadStory, saveStory, isCameraUnlocked, applyFlagEffects, addEvidence } from '../story.js';
import { triggerAutoSave, captureSnapshot, markChapterCompleted } from '../save-system.js';
import { playMessage, playSend, playCrackHum } from '../sound.js';
import { runOsTimeskip } from '../timeskip.js';
import { openCatatanIkoModal } from './catatan-iko.js';

const compiled = {};
const getScript = (ch) => (compiled[ch] ||= compile(chatChapters[ch]?.script || []));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function bubbleHtml(entry, prev) {
  if (entry.from === 'system') return `<div class="cc-sys">${esc(entry.text)}</div>`;
  const cont = prev && prev.from === entry.from ? ' cont' : '';
  let inner;
  if (entry.sticker) {
    inner = `<div class="cc-sticker">${stickerSvg(entry.sticker)}</div>`;
  } else if (entry.photo === 'selfie') {
    inner = `<div class="cc-photo">${selfiePhotoHtml(false)}</div>`;
  } else if (entry.photo === 'selfie_silly') {
    inner = `<div class="cc-photo">${selfiePhotoHtml(true)}</div>`;
  } else if (entry.photo === 'keychain') {
    inner = `<div class="cc-photo">${keychainPhotoHtml()}</div>`;
  } else if (entry.photo === 'note') {
    inner = `<div class="cc-photo">${notePhotoHtml()}</div>`;
  } else if (entry.photo) {
    inner = `<div class="cc-photo">${taskPhotoHtml()}</div>`;
  } else if (entry.deleted) {
    inner = `<div class="cc-bubble cc-deleted">Pesan ini telah dihapus.</div>`;
  } else {
    const compareAttr = entry.slipCompare ? ` data-compare="${esc(JSON.stringify(entry.slipCompare))}"` : '';
    const evAttr = entry.evId ? ` data-ev="${esc(entry.evId)}"` : '';
    const slipBtn = entry.slipTopic
      ? `<button class="cc-slip-btn" type="button" data-slip="${esc(entry.slipTopic)}"${compareAttr}${evAttr}>Pernah cerita?</button>`
      : '';
    inner = `<div class="cc-bubble-wrap"><div class="cc-bubble">${esc(entry.text)}</div>${slipBtn}</div>`;
  }
  if (entry.from === 'ren') return `<div class="cc-row ren${cont}"><div class="cc-ava">R</div>${inner}</div>`;
  return `<div class="cc-row iko${cont}">${inner}</div>`;
}

export const chatcatApp = {
  id: 'chatcat',
  icon: '💬',
  title: 'Chatcat.exe',
  width: 390,
  height: 550,
  badge() {
    return loadStory().unread ? 1 : 0;
  },
  render(body) {
    body.classList.add('cc-body');
    body.innerHTML = `
      <div class="cc">
        <div class="cc-head">
          <div class="cc-ava big">R</div>
          <div class="cc-head-info">
            <div class="cc-name">Ren</div>
            <div class="cc-status">online</div>
          </div>
          <button class="cc-catatan-btn" type="button" title="Catatan Iko">📓</button>
          <div class="cc-clock"></div>
        </div>
        <div class="cc-log"></div>
        <div class="cc-typing" hidden>Ren sedang mengetik<span>...</span></div>
        <div class="cc-foot"></div>
        <div class="cc-slip-modal" hidden>
          <div class="cc-slip-card">
            <div class="cc-slip-head">Cari Riwayat Chat</div>
            <div class="cc-slip-query"></div>
            <div class="cc-slip-res">Tidak ditemukan percakapan tentang ini.</div>
            <button class="btn-pink cc-slip-close" type="button">Tutup</button>
          </div>
        </div>
      </div>`;

    const ccRoot = body.querySelector('.cc');
    const headAva = body.querySelector('.cc-head .cc-ava');
    const logEl = body.querySelector('.cc-log');
    const typingEl = body.querySelector('.cc-typing');
    const footEl = body.querySelector('.cc-foot');
    const statusEl = body.querySelector('.cc-status');
    const clockEl = body.querySelector('.cc-clock');
    const slipModal = body.querySelector('.cc-slip-modal');
    const slipHead = body.querySelector('.cc-slip-head');
    const slipQuery = body.querySelector('.cc-slip-query');
    const slipRes = body.querySelector('.cc-slip-res');

    body.querySelector('.cc-catatan-btn').onclick = () => openCatatanIkoModal(ccRoot);
    body.querySelector('.cc-slip-close').onclick = () => { slipModal.hidden = true; };
    logEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.cc-slip-btn');
      if (!btn) return;
      if (btn.dataset.ev) {
        const sEv = loadStory();
        if (addEvidence(sEv.flags, btn.dataset.ev)) saveStory(sEv, { silent: true });
      }
      const rawCmp = btn.dataset.compare;
      if (rawCmp) {
        try {
          const [a, b] = JSON.parse(rawCmp);
          slipHead.textContent = 'Kontradiksi Ucapan Ren';
          slipQuery.textContent = `Topik: "${btn.dataset.slip}"`;
          slipRes.innerHTML = `<div class="cc-cmp-item"><b>Sebelumnya:</b> ${esc(a)}</div><div class="cc-cmp-item"><b>Sekarang:</b> ${esc(b)}</div>`;
        } catch {
          slipHead.textContent = 'Cari Riwayat Chat';
          slipQuery.textContent = `Kata kunci: "${btn.dataset.slip}"`;
          slipRes.textContent = 'Tidak ditemukan percakapan tentang ini.';
        }
      } else {
        slipHead.textContent = 'Cari Riwayat Chat';
        slipQuery.textContent = `Kata kunci: "${btn.dataset.slip}"`;
        slipRes.textContent = 'Tidak ditemukan percakapan tentang ini.';
      }
      slipModal.hidden = false;
    });

    let running = false;
    let gen = 0;
    let pendingResolve = null;

    const scrollDown = () => { logEl.scrollTop = logEl.scrollHeight; };

    const syncHeader = (s) => {
      clockEl.textContent = s.timeLabel ? s.timeLabel : '';
    };

    const renderIdle = (s) => {
      syncHeader(s);
      if (s.waiting === 'selfie') {
        footEl.innerHTML = isCameraUnlocked()
          ? `<div class="cc-idle">Buka <b>Camera.exe</b> lalu ambil pap diri buat dikirim ke Ren</div>`
          : `<div class="cc-idle">Buka <b>???.exe</b> di desktop • Kata kunci: <b>camera</b></div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'task_photo') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> dan klik laptop buat ambil foto tugas...</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'keychain_photo') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> dan klik tas sekolah...</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'school_break') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> • Ketuk pintu kamar untuk berangkat sekolah</div>`;
        statusEl.textContent = 'offline';
      } else if (s.waiting === 'warung_chat') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> untuk lanjut di kelas & pulang sekolah</div>`;
        statusEl.textContent = 'offline';
      } else if (s.waiting === 'reach_home' || s.waiting === 'bab3_reach_home') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> untuk jalan sampai rumah</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab3_leave_door') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> • Ketuk pintu kamar untuk berangkat sekolah</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab3_school_break') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> untuk masuk gerbang, lorong, dan cek laci kelas</div>`;
        statusEl.textContent = 'offline';
      } else if (s.waiting === 'bab3_leave_school') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> • Klik Tas Sekolah di kelas saat siap pulang</div>`;
        statusEl.textContent = 'offline';
      } else if (s.waiting === 'bab3_ren_lihat_window') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> dan klik <b>Jendela</b> (25 detik)</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab3_ren_lihat_drawer') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> dan klik <b>Laci</b> (25 detik)</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab4_school_montage') {
        footEl.innerHTML = `<div class="cc-idle">Buka <b>Camera.exe</b> • Ketuk pintu kamar untuk berangkat sekolah</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab4_blackout_run') {
        footEl.innerHTML = `<div class="cc-idle">Ada rekaman baru • Buka <b>Camera.exe</b></div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab4_meet_ren') {
        footEl.innerHTML = `<div class="cc-idle">Ren menunggu di luar rumah • Buka <b>Camera.exe</b>, buka pintu depan, lalu tekan <b>E</b> ke Ren</div>`;
        statusEl.textContent = 'online';
      } else if (s.waiting === 'bab5_main') {
        footEl.innerHTML = `<div class="cc-idle">Bab 5: Pilihan • Buka <b>Camera.exe</b> untuk melanjutkan</div>`;
        statusEl.textContent = 'online';
      } else if (s.slept) {
        footEl.innerHTML = `<div class="cc-idle">Bab ${s.chapter} selesai • Progress tersimpan di menu Chapter</div>`;
        statusEl.textContent = 'offline';
      } else if (s.done) {
        footEl.innerHTML = s.chapter >= 4
          ? `<div class="cc-idle">Bab ${s.chapter} selesai • Progress tersimpan di menu Chapter</div>`
          : `<div class="cc-idle">Ren sedang offline • Buka Camera.exe (klik kasur untuk tidur)</div>`;
        statusEl.textContent = 'offline';
      } else {
        footEl.innerHTML = '';
        statusEl.textContent = 'online';
      }
    };

    const renderLog = () => {
      const s = loadStory();
      logEl.innerHTML = s.log.map((e, i) => bubbleHtml(e, s.log[i - 1])).join('');
      scrollDown();
      renderIdle(s);
    };

    const appendEntry = (s, entry) => {
      const prev = s.log[s.log.length - 1];
      s.log.push(entry);
      logEl.insertAdjacentHTML('beforeend', bubbleHtml(entry, prev));
      scrollDown();
    };

    let nudgeTimers = [];
    let nudgedThisChoice = false;
    const clearNudges = () => {
      nudgeTimers.forEach((t) => clearTimeout(t));
      nudgeTimers = [];
    };

    const startNudgeIfEligible = (sNow) => {
      clearNudges();
      nudgedThisChoice = false;
      if (sNow.chapter !== 3) return;
      if (!bab3NudgeConfig.activeIn.includes(sNow.phase)) return;
      const used = sNow.school?.nudgeUsedPhases || [];
      if (used.includes(sNow.phase)) return;

      bab3NudgeConfig.steps.forEach((step, idx) => {
        const tid = setTimeout(() => {
          if (!body.isConnected || !pendingResolve) return;
          const st = loadStory();
          if (idx === 0) {
            if (!Array.isArray(st.school.nudgeUsedPhases)) st.school.nudgeUsedPhases = [];
            if (!st.school.nudgeUsedPhases.includes(st.phase)) st.school.nudgeUsedPhases.push(st.phase);
          }
          nudgedThisChoice = true;
          appendEntry(st, { from: 'ren', text: step.text });
          if (step.effects) applyFlagEffects(st.flags, step.effects, st.chapter);
          saveStory(st, { silent: true });
          playMessage();
        }, step.afterSec * 1000);
        nudgeTimers.push(tid);
      });
    };

    const askChoice = (options, state, isLocationCard = false) =>
      new Promise((resolve) => {
        pendingResolve = resolve;
        const visible = options
          .map((o, i) => ({ o, i }))
          .filter(({ o }) => !o.showIf || o.showIf(state));
        if (isLocationCard) {
          footEl.innerHTML = `
            <div class="cc-loc-card">
              <div class="cc-loc-head">Permintaan Lokasi • Ren</div>
              <div class="cc-loc-sub">Ren ingin melihat lokasimu saat pulang sekolah.</div>
              <div class="cc-loc-btns">
                ${visible
                  .map(({ o, i }) => `<button class="cc-choice" data-i="${i}">${esc(o.cardLabel || o.label)}</button>`)
                  .join('')}
              </div>
            </div>`;
        } else {
          footEl.innerHTML = visible
            .map(({ o, i }) => `<button class="cc-choice" data-i="${i}">${esc(o.label)}</button>`)
            .join('');
        }
        startNudgeIfEligible(loadStory());
        footEl.querySelectorAll('.cc-choice').forEach((btn) => {
          btn.onclick = () => {
            clearNudges();
            footEl.innerHTML = '';
            pendingResolve = null;
            resolve(Number(btn.dataset.i));
          };
        });
      });

    async function run() {
      if (running) return;
      running = true;
      const myGen = gen;
      const alive = () => body.isConnected && myGen === gen;
      try {
        while (alive()) {
          const s = loadStory();
          const script = getScript(s.chapter);
          if (s.waiting || s.done) { renderIdle(s); break; }
          const node = script[s.ptr];
          if (!node) { s.done = true; saveStory(s); renderIdle(s); break; }

          if (node.type === 'msg') {
            typingEl.hidden = false;
            statusEl.textContent = 'mengetik...';
            const len = node.text ? node.text.length : 8;
            await sleep(420 + Math.min(1250, len * 36));
            typingEl.hidden = true;
            statusEl.textContent = 'online';
            if (!alive()) break;
            const s2 = loadStory();
            const entry = node.text
              ? {
                  from: 'ren',
                  text: node.text,
                  ...(node.slipTopic ? { slipTopic: node.slipTopic } : {}),
                  ...(node.slipCompare ? { slipCompare: node.slipCompare } : {}),
                  ...(node.evId ? { evId: node.evId } : {}),
                }
              : { from: 'ren', sticker: node.sticker };
            appendEntry(s2, entry);
            s2.ptr += 1;
            s2.unread = false;
            saveStory(s2);
            playMessage();
            await sleep(160);
          } else if (node.type === 'typingDelay') {
            typingEl.hidden = false;
            statusEl.textContent = 'sedang mengetik...';
            await sleep(node.typingMs || 10000);
            typingEl.hidden = true;
            statusEl.textContent = 'online';
            await sleep(node.pauseMs || 900);
            if (!alive()) break;
            const s2 = loadStory();
            s2.ptr += 1;
            saveStory(s2, { silent: true });
          } else if (node.type === 'delay') {
            await sleep(node.ms || 4000);
            if (!alive()) break;
            const s2 = loadStory();
            s2.ptr += 1;
            saveStory(s2, { silent: true });
          } else if (node.type === 'deleted') {
            const s0 = loadStory();
            if (node.clockLabel) s0.timeLabel = node.clockLabel;
            saveStory(s0, { silent: true });
            syncHeader(s0);
            typingEl.hidden = false;
            statusEl.textContent = 'sedang mengetik...';
            await sleep(node.typingMs || 8000);
            typingEl.hidden = true;
            statusEl.textContent = 'online';
            if (!alive()) break;
            const s2 = loadStory();
            appendEntry(s2, { from: 'ren', deleted: true });
            s2.ptr += 1;
            s2.unread = false;
            saveStory(s2);
            playMessage();
            await sleep(250);
          } else if (node.type === 'ikoMsg') {
            await sleep(420);
            if (!alive()) break;
            const s2 = loadStory();
            appendEntry(s2, { from: 'iko', text: node.text });
            s2.ptr += 1;
            saveStory(s2);
            playSend();
            await sleep(320);
          } else if (node.type === 'ikoPhoto') {
            await sleep(220);
            if (!alive()) break;
            const s2 = loadStory();
            appendEntry(s2, { from: 'iko', photo: node.kind });
            s2.ptr += 1;
            saveStory(s2);
            playSend();
            await sleep(260);
          } else if (node.type === 'effects') {
            applyFlagEffects(s.flags, node.effects, s.chapter);
            s.ptr += 1;
            saveStory(s, { silent: true });
          } else if (node.type === 'crack') {
            playCrackHum();
            if (node.level === 'medium') {
              const dupText = node.text || 'ga apa-apa';
              const s2 = loadStory();
              appendEntry(s2, { from: 'ren', text: dupText });
              saveStory(s2, { silent: true });
              playMessage();
              await sleep(340);
              if (!alive()) break;
              const s3 = loadStory();
              appendEntry(s3, { from: 'ren', text: dupText });
              saveStory(s3, { silent: true });
              playMessage();
              await sleep(650);
              if (!alive()) break;
              const s4 = loadStory();
              if (s4.log.length) s4.log[s4.log.length - 1] = { from: 'ren', deleted: true };
              s4.ptr += 1;
              saveStory(s4);
              renderLog();
              await sleep(320);
            } else if (node.level === 'strong') {
              // Typing flicker on-off-on + 300ms avatar glitch
              headAva?.classList.add('cc-ava-glitch');
              setTimeout(() => headAva?.classList.remove('cc-ava-glitch'), 320);
              for (let f = 0; f < 3; f++) {
                typingEl.hidden = false;
                statusEl.textContent = 'sedang mengetik...';
                await sleep(380);
                typingEl.hidden = true;
                statusEl.textContent = 'online';
                await sleep(240);
                if (!alive()) break;
              }
              if (!alive()) break;
              const s2 = loadStory();
              s2.ptr += 1;
              saveStory(s2, { silent: true });
            } else {
              s.ptr += 1;
              saveStory(s, { silent: true });
            }
          } else if (node.type === 'sysFlash') {
            const flashDiv = document.createElement('div');
            flashDiv.className = 'cc-sys cc-sys-flash';
            flashDiv.textContent = node.text;
            logEl.appendChild(flashDiv);
            scrollDown();
            await sleep(node.durationMs || 1100);
            flashDiv.remove();
            if (!alive()) break;
            const s2 = loadStory();
            s2.ptr += 1;
            saveStory(s2, { silent: true });
          } else if (node.type === 'phase') {
            s.phase = node.phase;
            s.ptr += 1;
            saveStory(s);
          } else if (node.type === 'time') {
            s.timeLabel = node.timeLabel || '';
            if (node.tod) {
              s.timeOfDay = node.tod === 'morning' ? 'morning' : 'night';
              s.dayPeriod = node.tod;
              if (node.tod === 'night') s.curtainsOpen = false;
            }
            s.ptr += 1;
            saveStory(s);
            syncHeader(s);
          } else if (node.type === 'timeskip') {
            s.ptr += 1;
            saveStory(s, { silent: true });
            await runOsTimeskip({
              time: node.time,
              text: node.text,
              theme: node.theme || 'dark',
              glitch: !!node.glitch,
              holdMs: node.holdMs || 950,
            });
            if (!alive()) break;
          } else if (node.type === 'system') {
            await sleep(420);
            if (!alive()) break;
            const s2 = loadStory();
            appendEntry(s2, { from: 'system', text: node.text });
            s2.ptr += 1;
            saveStory(s2);
          } else if (node.type === 'goto') {
            s.ptr = node.target;
            saveStory(s, { silent: true });
          } else if (node.type === 'if') {
            const ok = node.test({ flags: s.flags, cameraUnlocked: isCameraUnlocked() });
            s.ptr = ok ? s.ptr + 1 : node.target;
            saveStory(s, { silent: true });
          } else if (node.type === 'wait') {
            s.waiting = node.what;
            saveStory(s);
            renderIdle(s);
            break;
          } else if (node.type === 'end') {
            s.done = true;
            if (s.chapter === 4) s.slept = true;
            saveStory(s);
            if (s.chapter === 4) {
              markChapterCompleted(4, captureSnapshot('Bab 4: Retak Tamat'));
            }
            triggerAutoSave(`Chatcat • Bab ${s.chapter} selesai`);
            renderIdle(s);
            break;
          } else if (node.type === 'choice') {
            await sleep(220);
            if (!alive()) break;
            const picked = await askChoice(
              node.options,
              { flags: s.flags, cameraUnlocked: isCameraUnlocked() },
              !!node.isLocationCard,
            );
            if (picked == null || !alive()) break;
            const wasNudged = nudgedThisChoice;
            nudgedThisChoice = false;
            const s2 = loadStory();
            const opt = node.options[picked];
            appendEntry(s2, { from: 'iko', text: opt.label });
            applyFlagEffects(s2.flags, opt.effects, s2.chapter);
            s2.ptr = opt.target;
            saveStory(s2);
            playSend();
            triggerAutoSave(`Chatcat • Bab ${s2.chapter}`);
            if (wasNudged) {
              for (const line of bab3NudgeConfig.onReplyAfterNudge) {
                await sleep(520);
                if (!alive()) break;
                const sn = loadStory();
                appendEntry(sn, { from: 'ren', text: line });
                saveStory(sn, { silent: true });
                playMessage();
              }
            }
            await sleep(320);
          } else {
            s.ptr += 1;
            saveStory(s, { silent: true });
          }
        }
      } finally {
        running = false;
        typingEl.hidden = true;
        if (body.isConnected && myGen !== gen) setTimeout(run, 0);
      }
    }

    const opened = loadStory();
    if (opened.unread) {
      opened.unread = false;
      saveStory(opened, { silent: true });
    }

    const onStory = () => {
      if (!body.isConnected) {
        clearNudges();
        return window.removeEventListener('happios:story-updated', onStory);
      }
      if (running) return;
      const s = loadStory();
      if (s.unread) { s.unread = false; saveStory(s, { silent: true }); }
      renderLog();
      run();
    };
    const onLoaded = () => {
      if (!body.isConnected) {
        clearNudges();
        return window.removeEventListener('happios:state-loaded', onLoaded);
      }
      clearNudges();
      gen += 1;
      pendingResolve?.(null);
      pendingResolve = null;
      renderLog();
      run();
    };
    window.addEventListener('happios:story-updated', onStory);
    window.addEventListener('happios:state-loaded', onLoaded);

    renderLog();
    requestAnimationFrame(() => run());
  },
};
