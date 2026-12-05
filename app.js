'use strict';

/* ============================== 常量 ============================== */

const TYPE_NAMES = [
  'RoomState', 'GameStartEvent', 'ReadyRequest',
  'LocationConfirmRequest', 'LocationConflict', 'PlayerLocation', 'LocationConflictEvent', 'RoomSnapshot',
  'CreateRoomRequest', 'CreateRoomResponse', 'JoinRoomRequest', 'JoinRoomResponse',
  'DissolveRoomRequest', 'DissolveRoomResponse',
  'GameState', 'GameResult',
  'DiscardRequest', 'SelfDrawWinRequest', 'DeclareQuadRequest',
  'ClaimHuRequest', 'ClaimPengRequest', 'ClaimZhaoRequest', 'ClaimChiRequest',
  'PassRequest', 'DeclareBaoRequest', 'VoiceRequest', 'VoiceEvent',
  'GameHistoryListRequest', 'GameHistoryListResponse',
  'GameHistoryGetRequest', 'GameHistoryGetResponse',
  'GetProfileRequest', 'GetProfileResponse', 'UpdateProfileRequest', 'UpdateProfileResponse',
  'CompetitionSummary', 'CompetitionMember', 'CompetitionDetail',
  'CompetitionLeaderboardEntry', 'CreateCompetitionRequest', 'CreateCompetitionResponse',
  'EndCompetitionRequest', 'EndCompetitionResponse', 'ApplyCompetitionRequest', 'ApplyCompetitionResponse',
  'ReviewCompetitionRequest', 'ReviewCompetitionResponse', 'LeaveCompetitionRequest', 'LeaveCompetitionResponse',
  'RemoveCompetitionMemberRequest', 'RemoveCompetitionMemberResponse',
  'ListCompetitionsRequest', 'ListCompetitionsResponse', 'GetCompetitionRequest', 'GetCompetitionResponse',
  'CompetitionLeaderboardRequest', 'CompetitionLeaderboardResponse',
  'ShopProduct', 'DiamondWallet', 'DiamondLedgerEntry',
  'GetWalletRequest', 'GetWalletResponse',
  'ListShopProductsRequest', 'ListShopProductsResponse',
  'PayParams', 'CreateRechargeOrderRequest', 'CreateRechargeOrderResponse',
  'RechargeOrder', 'GetRechargeOrderRequest', 'GetRechargeOrderResponse',
  'ListRechargeOrdersRequest', 'ListRechargeOrdersResponse',
  'InventoryItem', 'ListInventoryRequest', 'ListInventoryResponse',
  'PurchaseItemRequest', 'PurchaseItemResponse',
];

const OP_READY = 1;
const OP_LOCATION_CONFIRM = 2;
const OP_DISCARD = 10;
const OP_SELF_WIN = 11;
const OP_QUAD = 12;
const OP_HU = 13;
const OP_PENG = 14;
const OP_CHI = 15;
const OP_PASS = 16;
const OP_ZHAO = 17;
const OP_DECLARE_BAO = 19;
const OP_VOICE = 20;
const EV_ROOM = 100;
const EV_START = 101;
const EV_LOCATION_CONFLICT = 102;
const EV_SNAPSHOT = 103;
const EV_STATE = 200;
const EV_RESULT = 201;
const EV_VOICE = 202;

const RANKS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const RANKS_UPPER = ['', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
const SPECIAL_PLAYS = [
  [3, '三龙四坎'], [4, '归'], [5, '三招胡'], [6, '圈'], [7, '飞天'],
  [8, '黑开'], [9, '困归'], [10, '红底'], [11, '堂底归'], [12, '二维码'], [13, '血战'],
];
const STATUS_LABEL = { waiting: '等待准备', playing: '行牌中', between_rounds: '局间准备', dissolved: '已解散' };
const PHASE_LABEL = { declaring: '爆牌声明', playing: '行牌', claiming: '响应中', finished: '本局结束' };
const MELD_LABEL = { 1: '碰', 2: '砍', 3: '招', 4: '垅', 5: '吃' };
const ACTION_LABEL = {
  start: '开局', draw: '摸牌', discard: '打牌', keep: '过牌', quad: '招/垅',
  peng: '碰', zhao: '招', chi: '吃', pass: '过', hu: '胡牌', draw_result: '黄庄', bao: '爆牌',
};
const QIA_LUAN_LABEL = { 1: '恰2/乱2', 2: '恰5/乱6', 3: '恰8/乱8', 4: '恰8/乱10' };
const PATTERN_LABEL = {
  self_draw: '自摸', qia_hu: '恰胡', luan_hu: '乱胡', red_hu: '红胡', black_hu: '黑胡',
  gui: '归', circle: '圈', red_circle: '红圈', air_fly: '飞天', black_opening: '黑开',
  three_long_four_kan: '三龙四坎', three_zhao: '三招胡', kun_hu: '坤胡', kun_gui: '困归',
  red_bottom: '红底', red_bottom_follow: '红底跟', hall_bottom_gui: '堂底归', qr_code: '二维码',
  bao_hu: '爆胡', sha_bao: '杀爆', ding_bao_hu: '顶爆胡',
};
// 预设语音：编号必须与 service 端 internal/match/voice.go 保持一致，
// 音频文件位于 web-client/audio/voice-<id>.m4a。
const VOICE_PRESETS = [
  { id: 1, text: '快点吧，我等到花儿都谢了' },
  { id: 2, text: '不好意思，我又胡了' },
  { id: 3, text: '你的牌打得也太好了吧' },
  { id: 4, text: '大家不要走，决战到天亮' },
  { id: 5, text: '手气真差，一张好牌都没有' },
  { id: 6, text: '碰！' },
  { id: 7, text: '胡了！' },
  { id: 8, text: '老板，给点力啊' },
];

/* ============================== 状态 ============================== */

const S = {
  apiBase: 'http://127.0.0.1:7350',
  serverKey: 'defaultkey',
  session: null,
  socket: null,
  socketReady: false,
  intentionalClose: false,
  reconnectTimer: null,
  refreshTimer: null,
  cid: 0,
  matchId: null,
  roomId: null,
  room: null,
  game: null,
  lastResult: null,
  selectedCard: null,
  auto: false,
  autoKey: '',
  autoReadyKey: '',
  logs: [],
  history: { cursor: '', items: [], loading: false },
  competitions: [],
  competitionId: '',
  modal: null,
  modalAction: false,
  location: null,
  locationAt: 0,
  locationModalOpen: false,
  locationConfirmSent: false,
  lastUpdate: 0,
};

let protoRoot = null;
let voiceAudio = null;
const T = {};
// proto 与 app.js 共用版本号：改协议后同时递增，避免浏览器命中旧缓存。
const PROTO_VER = '17';

/* ============================== 工具 ============================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function b64encode(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
function b64decode(text) {
  const binary = atob(text || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function encode(name, value = {}) {
  const type = T[name];
  if (!type) throw new Error(`未知消息类型 ${name}`);
  return b64encode(type.encode(type.fromObject(value)).finish());
}
function decode(name, payload) {
  const type = T[name];
  return type.toObject(type.decode(b64decode(payload)), { longs: String, defaults: true });
}
function cardText(card) {
  // 小写牌显示 一~十，大写牌显示 壹~拾，不再加「大/小」前缀。
  const rank = Number(card.rank);
  return (Number(card.suit) === 2 ? RANKS_UPPER : RANKS)[rank] || String(card.rank);
}
function cardKey(card) { return `${Number(card.suit)}-${Number(card.rank)}`; }
function sortCards(cards) {
  return [...(cards || [])].sort((a, b) => (Number(a.suit) - Number(b.suit)) || (Number(a.rank) - Number(b.rank)));
}
function fmtDelta(value) {
  const n = Number(value || 0);
  return n > 0 ? `+${n}` : `${n}`;
}
function deltaClass(value) { return Number(value || 0) > 0 ? 'pos' : Number(value || 0) < 0 ? 'neg' : ''; }
function fmtTime(sec) {
  const n = Number(sec || 0);
  if (!n) return '--';
  const d = new Date(n * 1000);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function toast(message, isError) {
  const root = $('#toast-root');
  const node = document.createElement('div');
  node.className = 'toast' + (isError ? ' err' : '');
  node.textContent = message;
  root.appendChild(node);
  setTimeout(() => node.remove(), 3200);
}
function log(message) {
  const time = new Date().toLocaleTimeString('zh-CN', { hour12: false });
  S.logs.unshift({ time, message });
  if (S.logs.length > 80) S.logs.length = 80;
  renderLog();
}
function parseErrorText(text) {
  if (!text) return '请求失败';
  try {
    const data = JSON.parse(text);
    const raw = data.message || data.error || text;
    return String(raw).replace(/^rpc error: code = \w+ desc = /, '');
  } catch (_) {
    return text;
  }
}

/* ============================== Proto / 登录 ============================== */

async function loadProtos() {
  protoRoot = new protobuf.Root();
  protoRoot.resolvePath = (_origin, target) => {
    const clean = target.replace(/^api\/proto\//, '').replace(/^proto\//, '').split('?')[0];
    return `proto/${clean}?v=${PROTO_VER}`;
  };
  await protoRoot.load(['common.proto', 'auth.proto', 'room.proto', 'game.proto', 'history.proto', 'competition.proto', 'shop.proto']
    .map((name) => `proto/${name}?v=${PROTO_VER}`));
  for (const name of TYPE_NAMES) T[name] = protoRoot.lookupType(`daer.api.${name}`);
}

function genDeviceId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
function stored(key) { return sessionStorage.getItem('daer.' + key); }
function setStored(key, value) {
  if (value == null) sessionStorage.removeItem('daer.' + key);
  else sessionStorage.setItem('daer.' + key, value);
}

async function deviceAuth(server, key, deviceId) {
  const username = 'web_' + deviceId.replace(/[^a-z0-9]/gi, '').slice(0, 12);
  const res = await fetch(`${server}/v2/account/authenticate/device?create=true&username=${username}`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(key + ':'), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: deviceId }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(parseErrorText(text));
  return JSON.parse(text);
}

async function rpc(name, requestType, responseType, payload = {}) {
  if (!S.session) throw new Error('未登录');
  const res = await fetch(`${S.apiBase}/v2/rpc/${name}?unwrap=true`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${S.session.token}`, 'Content-Type': 'application/json' },
    body: encode(requestType, payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(parseErrorText(text));
  const unwrapped = text.trim().startsWith('"') ? JSON.parse(text) : text.trim();
  return decode(responseType, unwrapped);
}

async function refreshSession() {
  if (!S.session) return;
  const auth = await deviceAuth(S.apiBase, S.serverKey, S.session.deviceId);
  S.session.token = auth.token;
}

async function doLogin() {
  const server = $('#login-server').value.trim().replace(/\/+$/, '');
  const key = $('#login-key').value.trim();
  const enteredNickname = $('#login-nickname').value.trim();
  if (!server || !key) throw new Error('请填写服务器地址与 Key');
  if (!/^https?:\/\//.test(server)) throw new Error('服务器地址需以 http:// 或 https:// 开头');

  let deviceId = stored('deviceId');
  if (!deviceId) { deviceId = genDeviceId(); setStored('deviceId', deviceId); }

  setLoading($('#btn-login'), true, '登录中…');
  try {
    const auth = await deviceAuth(server, key, deviceId);
    S.apiBase = server;
    S.serverKey = key;
    S.session = {
      userId: '',
      token: auth.token,
      deviceId,
      nickname: enteredNickname,
    };

    let profile = await rpc('user_get_profile', 'GetProfileRequest', 'GetProfileResponse', {});
    S.session.userId = profile.userId || '';
    let nickname = enteredNickname || profile.nickname || `玩家${(profile.userId || '0000').slice(0, 4)}`;
    if (nickname.length > 32) nickname = nickname.slice(0, 32);
    if (profile.needProfile || nickname !== profile.nickname) {
      await rpc('user_update_profile', 'UpdateProfileRequest', 'UpdateProfileResponse', { nickname });
      profile = { ...profile, nickname, needProfile: false };
    }
    S.session.nickname = nickname;
    setStored('nickname', nickname);
    setStored('server', server);
    setStored('key', key);
    setStored('auto', '1');

    startTokenRefresh();
    await enterLobby();
  } finally {
    setLoading($('#btn-login'), false);
  }
}

function startTokenRefresh() {
  if (S.refreshTimer) clearInterval(S.refreshTimer);
  S.refreshTimer = setInterval(async () => {
    try { await refreshSession(); } catch (err) { console.warn('刷新 token 失败', err); }
  }, 45000);
}

function logout() {
  if (S.matchId && S.socket && S.socket.readyState === WebSocket.OPEN) {
    try { closeSocket(); } catch (_) {}
  }
  if (S.refreshTimer) clearInterval(S.refreshTimer);
  S.refreshTimer = null;
  S.session = null;
  S.room = null;
  S.game = null;
  S.matchId = null;
  S.roomId = null;
  S.competitions = [];
  S.competitionId = '';
  ['auto', 'matchId', 'roomId', 'nickname'].forEach((k) => setStored(k, null));
  showView('lobby');
  showView('login');
  $('#lobby-nickname').textContent = '未登录';
}

/* ============================== 大厅 ============================== */

async function enterLobby() {
  showView('lobby');
  $('#lobby-nickname').textContent = S.session.nickname;
  $('#lobby-userid').textContent = S.session.userId;
  $('#lobby-avatar').textContent = (S.session.nickname || '我').slice(0, 1);

  buildSpecialPlays();
  renderRecentRoom();
  loadLobbyStats();
  loadCompetitions();
  refreshShopBalance();

  const savedMatch = stored('matchId');
  const savedRoom = stored('roomId');
  if (savedMatch && savedRoom) {
    await resumeRoom();
  }
}

function loadLobbyStats() {
  rpc('game_history_list', 'GameHistoryListRequest', 'GameHistoryListResponse', { limit: 5 })
    .then((res) => {
      const items = res.rounds || [];
      $('#stat-rounds').textContent = String(items.length);
      if (items.length) {
        $('#stat-last-delta').textContent = fmtDelta(items[0].myDelta);
        $('#stat-last-delta').className = deltaClass(items[0].myDelta);
        $('#stat-total-delta').textContent = fmtDelta(items[0].myMatchTotal);
        $('#stat-total-delta').className = deltaClass(items[0].myMatchTotal);
      }
    })
    .catch((err) => console.warn('加载战绩失败', err));
}

function buildSpecialPlays() {
  const box = $('#special-plays');
  if (box.dataset.built === '1') return;
  box.dataset.built = '1';
  box.innerHTML = SPECIAL_PLAYS.map(([value, label]) =>
    `<label class="switch"><input type="checkbox" data-special="${value}" checked><span>${label}</span></label>`
  ).join('');
}

function renderRecentRoom() {
  const roomId = stored('roomId');
  if (roomId) {
    $('#recent-room').textContent = `房间 ${roomId}（未结束）`;
    $('#btn-rejoin').classList.remove('hidden');
  } else {
    $('#recent-room').textContent = '暂无';
    $('#btn-rejoin').classList.add('hidden');
  }
}

function readRulesForm() {
  const baseMode = Number($('#create-base-mode').value);
  return {
    maxPlayers: 3,
    baseMode,
    baseScore: Number($('#create-base-score').value),
    scoreCap: Number($('#create-cap').value),
    qiaLuanMode: Number($('#create-qia-luan').value),
    selfDrawDouble: $('#create-self-draw').checked,
    discardPayAll: $('#create-pay-all').checked,
    specialPlays: $$('#special-plays input[data-special]').filter((x) => x.checked).map((x) => Number(x.dataset.special)),
  };
}

// enterRoom 统一进房：创建、加入、刷新恢复都走这里。
// 先用响应铺一个房间壳让房间页立即可渲染，权威数据随后由 RoomState 覆盖。
function enterRoom(info, opts = {}) {
  S.roomId = info.roomId;
  S.matchId = info.matchId;
  S.competitionId = info.competitionId || '';
  S.room = {
    roomId: info.roomId,
    gameMode: info.gameMode || 'classic',
    maxPlayers: Number(info.maxPlayers || 3),
    status: info.status || 'waiting',
    rules: info.rules || {},
    competitionId: info.competitionId || '',
    players: [],
    currentRound: 0,
    totalDeltas: [],
    ownerId: '',
    rounds: 0,
  };
  S.game = null;
  S.lastResult = null;
  S.selectedCard = null;
  S.logs = [];
  setStored('roomId', info.roomId);
  setStored('matchId', info.matchId);
  showView('room');
  renderRoom();
  openRoomSocket();
  if (opts.toast) toast(opts.toast);
}

// resumeRoom 用本地房间号重新校验并恢复房间，房间不存在时清理本地记录。
async function resumeRoom() {
  const roomId = stored('roomId');
  if (!roomId || !S.session) return false;
  try {
    const res = await rpc('room_join', 'JoinRoomRequest', 'JoinRoomResponse', { roomId });
    enterRoom(res);
    return true;
  } catch (err) {
    if (/room not found|ROOM_NOT_FOUND/i.test(String(err.message || ''))) {
      setStored('roomId', null);
      setStored('matchId', null);
      toast('上次的房间已结束', true);
    }
    return false;
  }
}

async function createRoom() {
  setLoading($('#btn-create'), true, '创建中…');
  try {
    const competitionId = $('#create-competition').value || '';
    const res = await rpc('room_create', 'CreateRoomRequest', 'CreateRoomResponse', {
      gameMode: 'classic',
      rounds: Number($('#create-rounds').value),
      rules: readRulesForm(),
      competitionId,
    });
    enterRoom(res, { toast: `房间 ${res.roomId} 创建成功` });
  } catch (err) {
    toast(err.message, true);
  } finally {
    setLoading($('#btn-create'), false);
  }
}

async function joinRoom() {
  const code = $('#join-code').value.trim();
  if (!/^\d{6}$/.test(code)) return toast('请输入 6 位数字房间号', true);
  setLoading($('#btn-join'), true, '加入中…');
  try {
    const res = await rpc('room_join', 'JoinRoomRequest', 'JoinRoomResponse', { roomId: code });
    enterRoom(res, { toast: `已加入房间 ${res.roomId}` });
  } catch (err) {
    toast(err.message, true);
  } finally {
    setLoading($('#btn-join'), false);
  }
}

async function dissolveRoom() {
  if (!S.roomId) return;
  if (!confirm('确定解散当前房间吗？未打满的场将提前结束。')) return;
  try {
    await rpc('room_dissolve', 'DissolveRoomRequest', 'DissolveRoomResponse', { roomId: S.roomId });
    toast('房间已解散');
  } catch (err) {
    toast(err.message, true);
  }
}

function leaveRoom() {
  if (S.room && S.room.status === 'playing') {
    if (!confirm('本局正在进行，确定退出房间吗？')) return;
  }
  closeSocket();
  clearRoomState();
  showView('lobby');
  renderRecentRoom();
}

function clearRoomState() {
  S.room = null;
  S.game = null;
  S.lastResult = null;
  S.matchId = null;
  S.roomId = null;
  S.competitionId = '';
  S.selectedCard = null;
  S.locationModalOpen = false;
  S.locationConfirmSent = false;
  S.logs = [];
  setStored('roomId', null);
  setStored('matchId', null);
  renderLog();
}

/* ============================== 比赛 ============================== */

const COMPETITION_ROLE_LABEL = { owner: '拥有者', member: '成员', applicant: '待审批' };

function fillCompetitionSelect(select, emptyLabel) {
  if (!select) return;
  const current = select.value;
  const options = (S.competitions || [])
    .filter((c) => c.myRole === 'owner' || c.myRole === 'member')
    .map((c) => `<option value="${esc(c.competitionId)}">比赛 ${esc(c.competitionId)}</option>`);
  select.innerHTML = `<option value="">${esc(emptyLabel)}</option>` + options.join('');
  if (current && Array.from(select.options).some((o) => o.value === current)) select.value = current;
}

function renderCompetitionOptions() {
  fillCompetitionSelect($('#create-competition'), '不归属比赛');
  fillCompetitionSelect($('#history-competition'), '全部比赛');
}

async function loadCompetitions() {
  try {
    const res = await rpc('competition_list', 'ListCompetitionsRequest', 'ListCompetitionsResponse', {});
    S.competitions = res.competitions || [];
  } catch (err) {
    console.warn('加载比赛失败', err);
    S.competitions = [];
  }
  renderCompetitionList();
  renderCompetitionOptions();
}

function renderCompetitionList() {
  const box = $('#competition-list');
  if (!box) return;
  if (!S.competitions.length) {
    box.innerHTML = '<div class="muted">暂无比赛</div>';
    return;
  }
  box.innerHTML = S.competitions.map((c) => {
    const role = COMPETITION_ROLE_LABEL[c.myRole] || c.myRole || '';
    const pending = c.myRole === 'owner' && Number(c.pendingCount) > 0
      ? ` · <span class="tag owner">待审批 ${Number(c.pendingCount)}</span>` : '';
    return `<div class="history-item" data-comp-id="${esc(c.competitionId)}">
      <div class="history-head"><span>比赛 ${esc(c.competitionId)}</span><span class="muted">${esc(role)}</span></div>
      <div class="history-sub"><span>成员 ${Number(c.memberCount) || 0}</span>${pending}</div>
    </div>`;
  }).join('');
  box.querySelectorAll('[data-comp-id]').forEach((node) => {
    node.addEventListener('click', () => showCompetitionDetail(node.dataset.compId));
  });
}

function showCreateCompetitionModal() {
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>创建比赛</h2>
    <div class="modal-sub">比赛 ID 由服务端自动生成，创建后你会自动成为拥有者</div>
    <div class="modal-actions">
      <button class="btn ghost" data-close>取消</button>
      <button class="btn primary" id="comp-create-ok">创建</button>
    </div>
  </div></div>`);
  $('#comp-create-ok').addEventListener('click', async () => {
    const btn = $('#comp-create-ok');
    setLoading(btn, true, '创建中…');
    try {
      const res = await rpc('competition_create', 'CreateCompetitionRequest', 'CreateCompetitionResponse', {});
      const id = res.competition ? res.competition.competitionId : '';
      closeModal();
      toast(`比赛 ${id} 创建成功`);
      await loadCompetitions();
    } catch (err) {
      toast(err.message, true);
      setLoading(btn, false);
    }
  });
}

function showJoinCompetitionModal() {
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>加入比赛</h2>
    <div class="modal-sub">提交申请后需比赛拥有者同意</div>
    <label class="field">比赛 ID
      <input id="comp-join-id" maxlength="6" inputmode="numeric" placeholder="输入 6 位比赛 ID" autocomplete="off">
    </label>
    <div class="modal-actions">
      <button class="btn ghost" data-close>取消</button>
      <button class="btn primary" id="comp-join-ok">提交申请</button>
    </div>
  </div></div>`);
  $('#comp-join-ok').addEventListener('click', async () => {
    const id = $('#comp-join-id').value.trim();
    if (!/^\d{6}$/.test(id)) return toast('请输入 6 位数字比赛 ID', true);
    const btn = $('#comp-join-ok');
    setLoading(btn, true, '提交中…');
    try {
      const res = await rpc('competition_apply', 'ApplyCompetitionRequest', 'ApplyCompetitionResponse', { competitionId: id });
      closeModal();
      toast(res.status === 'active' ? '你已在该比赛中' : '申请已提交，等待拥有者同意');
      await loadCompetitions();
    } catch (err) {
      toast(err.message, true);
      setLoading(btn, false);
    }
  });
}

async function reviewCompetitionMember(id, userId, approve) {
  try {
    await rpc('competition_review', 'ReviewCompetitionRequest', 'ReviewCompetitionResponse', {
      competitionId: id, userId, approve,
    });
    toast(approve ? '已同意申请' : '已拒绝申请');
    await loadCompetitions();
    showCompetitionDetail(id);
  } catch (err) {
    toast(err.message, true);
  }
}

async function showCompetitionDetail(id) {
  let res;
  try {
    res = await rpc('competition_detail', 'GetCompetitionRequest', 'GetCompetitionResponse', { competitionId: id });
  } catch (err) {
    toast(err.message, true);
    closeModal();
    await loadCompetitions();
    return;
  }
  const detail = res.detail || {};
  const s = detail.summary || {};
  const members = detail.members || [];
  const pending = detail.pending || [];
  const selfId = S.session ? S.session.userId : '';
  const isOwner = s.myRole === 'owner' || (s.ownerId && s.ownerId === selfId);

  const memberRows = members.map((m) => `<tr>
    <td>${esc(m.nickname || m.userId)}</td>
    <td class="muted">${esc(m.userId)}</td>
    <td>${m.joinedAt ? fmtTime(m.joinedAt) : '--'}</td>
    ${isOwner ? `<td>${m.userId === selfId ? '' : `<button class="btn small danger" data-remove="${esc(m.userId)}">移除</button>`}</td>` : ''}
  </tr>`).join('');
  const pendingRows = pending.map((m) => `<tr>
    <td>${esc(m.nickname || m.userId)}</td>
    <td class="muted">${esc(m.userId)}</td>
    <td class="inline-actions">
      <button class="btn small primary" data-review="${esc(m.userId)}" data-approve="1">同意</button>
      <button class="btn small ghost" data-review="${esc(m.userId)}" data-approve="0">拒绝</button>
    </td>
  </tr>`).join('');

  const html = `<div class="modal-mask"><div class="modal wide">
    <h2>比赛详情</h2>
    <div class="modal-sub">比赛 ID ${esc(s.competitionId || id)} · ${esc(COMPETITION_ROLE_LABEL[s.myRole] || s.myRole || '')} · 成员 ${Number(s.memberCount) || 0} 人</div>
    <p class="hint">创建于 ${fmtTime(s.createdAt)}</p>
    <h3 style="margin:12px 0 6px">成员</h3>
    <table class="table-simple">
      <thead><tr><th>玩家</th><th>用户 ID</th><th>加入时间</th>${isOwner ? '<th>操作</th>' : ''}</tr></thead>
      <tbody>${memberRows || `<tr><td colspan="${isOwner ? 4 : 3}" class="muted">暂无成员</td></tr>`}</tbody>
    </table>
    ${isOwner ? `<h3 style="margin:16px 0 6px">待审批（${pending.length}）</h3>
      <table class="table-simple">
        <thead><tr><th>玩家</th><th>用户 ID</th><th>操作</th></tr></thead>
        <tbody>${pendingRows || '<tr><td colspan="3" class="muted">暂无申请</td></tr>'}</tbody>
      </table>` : ''}
    <div class="modal-actions">
      <button class="btn ghost" data-close>关闭</button>
      ${isOwner
        ? '<button class="btn" data-leaderboard>排行榜</button><button class="btn danger" data-end>结束比赛</button>'
        : '<button class="btn danger" data-leave>退出比赛</button>'}
    </div>
  </div></div>`;
  openModal(html);

  $$('#modal-root [data-review]').forEach((node) => {
    node.addEventListener('click', () => reviewCompetitionMember(id, node.dataset.review, node.dataset.approve === '1'));
  });
  $$('#modal-root [data-remove]').forEach((node) => {
    node.addEventListener('click', () => {
      const userId = node.dataset.remove;
      showConfirm('确定移除该成员吗？移除后该成员将看不到此比赛。', async () => {
        try {
          await rpc('competition_remove_member', 'RemoveCompetitionMemberRequest', 'RemoveCompetitionMemberResponse', { competitionId: id, userId });
          toast('已移除成员');
          await loadCompetitions();
          showCompetitionDetail(id);
        } catch (err) {
          toast(err.message, true);
        }
      });
    });
  });
  const lbBtn = $('#modal-root [data-leaderboard]');
  if (lbBtn) lbBtn.addEventListener('click', () => showCompetitionLeaderboard(id));
  const endBtn = $('#modal-root [data-end]');
  if (endBtn) {
    endBtn.addEventListener('click', () => {
      showConfirm('结束后所有成员都将看不到该比赛，且不可恢复，确定结束吗？', async () => {
        try {
          await rpc('competition_end', 'EndCompetitionRequest', 'EndCompetitionResponse', { competitionId: id });
          closeModal();
          toast('比赛已结束');
          await loadCompetitions();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });
  }
  const leaveBtn = $('#modal-root [data-leave]');
  if (leaveBtn) {
    leaveBtn.addEventListener('click', () => {
      showConfirm('退出后该比赛将从你的列表中隐藏，确定退出吗？', async () => {
        try {
          await rpc('competition_leave', 'LeaveCompetitionRequest', 'LeaveCompetitionResponse', { competitionId: id });
          closeModal();
          toast('已退出比赛');
          await loadCompetitions();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });
  }
}

function dateInputToMs(value, endOfDay) {
  if (!value) return 0;
  const time = new Date(value + (endOfDay ? 'T23:59:59.999' : 'T00:00:00')).getTime();
  return Number.isFinite(time) ? time : 0;
}

function dateValue(date) {
  const pad = (x) => String(x).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function defaultDateRange(days) {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  return { start: dateValue(start), end: dateValue(end) };
}

function showCompetitionLeaderboard(id) {
  const range = defaultDateRange(7);
  openModal(`<div class="modal-mask"><div class="modal wide">
    <h2>比赛排行榜</h2>
    <div class="modal-sub">仅比赛拥有者可查看；仅统计最近 30 天内的对局</div>
    <div class="filter-row">
      <label class="field">开始日期<input type="date" id="lb-start" value="${range.start}"></label>
      <label class="field">结束日期<input type="date" id="lb-end" value="${range.end}"></label>
      <button class="btn" id="lb-query">查询</button>
    </div>
    <div id="lb-result"><div class="muted">加载中…</div></div>
    <div class="modal-actions"><button class="btn ghost" data-close>关闭</button></div>
  </div></div>`);
  $('#lb-query').addEventListener('click', () => loadCompetitionLeaderboard(id));
  loadCompetitionLeaderboard(id);
}

async function loadCompetitionLeaderboard(id) {
  const box = $('#lb-result');
  if (!box) return;
  const startMs = dateInputToMs($('#lb-start').value, false);
  const endMs = dateInputToMs($('#lb-end').value, true);
  if (!startMs || !endMs) return toast('请选择完整的时间范围', true);
  if (startMs >= endMs) return toast('开始时间需早于结束时间', true);
  if (endMs - startMs > 30 * 24 * 3600 * 1000) return toast('查询范围不能超过 30 天', true);
  box.innerHTML = '<div class="muted">加载中…</div>';
  try {
    const res = await rpc('competition_leaderboard', 'CompetitionLeaderboardRequest', 'CompetitionLeaderboardResponse', {
      competitionId: id, startMs, endMs,
    });
    const entries = res.entries || [];
    const rows = entries.map((e) => `<tr>
      <td>${Number(e.rank)}</td>
      <td>${esc(e.nickname || e.userId)}</td>
      <td>${Number(e.rounds) || 0}</td>
      <td>${Number(e.wins) || 0}</td>
      <td class="${deltaClass(e.netScore)}">${fmtDelta(e.netScore)}</td>
    </tr>`).join('');
    const range = `统计区间：${fmtTime(Math.floor(Number(res.startMs) / 1000))} ~ ${fmtTime(Math.floor(Number(res.endMs) / 1000))}`;
    box.innerHTML = `<div class="hint">${range}</div>
      <table class="table-simple">
        <thead><tr><th>排名</th><th>玩家</th><th>局数</th><th>胜局</th><th>净得分</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="5" class="muted">该时间段内暂无对局</td></tr>'}</tbody>
      </table>`;
  } catch (err) {
    box.innerHTML = `<div class="muted">${esc(err.message)}</div>`;
  }
}

/* ============================== WebSocket ============================== */

function openRoomSocket() {
  closeSocket();
  S.intentionalClose = false;
  const wsBase = S.apiBase.replace(/^http/, 'ws');
  const url = `${wsBase}/ws?token=${encodeURIComponent(S.session.token)}&format=json&status=true`;
  let ws;
  try {
    ws = new WebSocket(url);
  } catch (err) {
    toast('无法连接实时对局：' + err.message, true);
    return;
  }
  S.socket = ws;
  S.socketReady = false;

  ws.onopen = async () => {
    S.socketReady = true;
    await ensureLocation();
    joinMatch();
  };
  ws.onmessage = (event) => {
    try { handleSocketMessage(JSON.parse(event.data)); } catch (err) { console.error('处理消息失败', err); }
  };
  ws.onclose = () => {
    S.socketReady = false;
    if (S.intentionalClose) return;
    if (S.room && S.room.status === 'dissolved') return;
    toast('与房间的连接已断开，正在重连…', true);
    scheduleReconnect();
  };
  ws.onerror = () => { /* onclose 统一处理 */ };
}

function closeSocket() {
  S.intentionalClose = true;
  if (S.reconnectTimer) { clearTimeout(S.reconnectTimer); S.reconnectTimer = null; }
  if (S.socket) {
    try { S.socket.close(); } catch (_) {}
  }
  S.socket = null;
  S.socketReady = false;
}

// ensureLocation 获取并缓存经纬度，供进房时上报做位置相近判定。
// 无定位能力、拒绝授权或超时都返回 null，服务端会跳过该玩家的位置判定。
function ensureLocation() {
  if (S.location && Date.now() - S.locationAt < 5 * 60 * 1000) {
    return Promise.resolve(S.location);
  }
  if (!navigator.geolocation) return Promise.resolve(null);
  return new Promise((resolve) => {
    const finish = (pos) => {
      if (pos && pos.coords) {
        S.location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        S.locationAt = Date.now();
        resolve(S.location);
        return;
      }
      resolve(null);
    };
    const timer = setTimeout(() => finish(null), 6000);
    navigator.geolocation.getCurrentPosition(
      (pos) => { clearTimeout(timer); finish(pos); },
      () => { clearTimeout(timer); finish(null); },
      { enableHighAccuracy: false, timeout: 5000, maximumAge: 5 * 60 * 1000 },
    );
  });
}

function joinMatch() {
  if (!S.socket || !S.matchId) return;
  S.cid += 1;
  const body = { match_id: S.matchId };
  if (S.location) {
    body.metadata = {
      lat: S.location.lat.toFixed(6),
      lng: S.location.lng.toFixed(6),
    };
  }
  S.socket.send(JSON.stringify({ cid: String(S.cid), match_join: body }));
}

function scheduleReconnect() {
  if (S.reconnectTimer) return;
  if (!S.session || !S.matchId) return;
  S.reconnectTimer = setTimeout(async () => {
    S.reconnectTimer = null;
    try {
      await refreshSession();
      openRoomSocket();
    } catch (err) {
      scheduleReconnect();
    }
  }, 2000);
}

function sendOp(type, payload = {}) {
  if (!S.socket || S.socket.readyState !== WebSocket.OPEN) {
    toast('连接尚未就绪，请稍后重试', true);
    return false;
  }
  S.socket.send(JSON.stringify({
    match_data_send: {
      match_id: S.matchId,
      op_code: type,
      data: encode(payloadTypeFor(type), payload),
      reliable: true,
    },
  }));
  return true;
}

function payloadTypeFor(op) {
  switch (op) {
    case OP_READY: return 'ReadyRequest';
    case OP_LOCATION_CONFIRM: return 'LocationConfirmRequest';
    case OP_DISCARD: return 'DiscardRequest';
    case OP_SELF_WIN: return 'SelfDrawWinRequest';
    case OP_QUAD: return 'DeclareQuadRequest';
    case OP_HU: return 'ClaimHuRequest';
    case OP_PENG: return 'ClaimPengRequest';
    case OP_ZHAO: return 'ClaimZhaoRequest';
    case OP_CHI: return 'ClaimChiRequest';
    case OP_PASS: return 'PassRequest';
    case OP_DECLARE_BAO: return 'DeclareBaoRequest';
    case OP_VOICE: return 'VoiceRequest';
    default: throw new Error('未知操作码 ' + op);
  }
}

function handleSocketMessage(msg) {
  if (msg.error) {
    const text = msg.error.message || JSON.stringify(msg.error);
    const fatal = /match not found|match_not_found|not found/i.test(text);
    if (fatal) {
      // 房间已被服务端销毁（解散/超时）：停止重连并清理本地房间，回到大厅。
      closeSocket();
      clearRoomState();
      showView('lobby');
      renderRecentRoom();
      toast('房间已结束', true);
      return;
    }
    toast(text, true);
    // 托管状态下打牌被拒时，换一张候选牌重试，避免同一局面卡死。
    if (S.auto && S.game && S.game.phase === 'playing'
      && Number(S.game.currentSeat) === Number(S.game.selfSeat)) {
      S.autoKey = '';
      S.autoLoop = (Number(S.autoLoop) || 0) + 1;
      setTimeout(autoAct, autoDelay());
    }
    return;
  }
  const data = msg.match_data;
  if (!data) return;
  const op = Number(data.op_code);
  const payload = data.data || '';
  if (op === EV_ROOM) onRoomState(decode('RoomState', payload));
  else if (op === EV_START) onGameStart(decode('GameStartEvent', payload));
  else if (op === EV_LOCATION_CONFLICT) onLocationConflict(decode('LocationConflictEvent', payload));
  else if (op === EV_SNAPSHOT) onRoomSnapshot(decode('RoomSnapshot', payload));
  else if (op === EV_STATE) onGameState(decode('GameState', payload));
  else if (op === EV_RESULT) onGameResult(decode('GameResult', payload));
  else if (op === EV_VOICE) onVoiceEvent(decode('VoiceEvent', payload));
}

/* ============================== 事件 ============================== */

function onRoomState(room) {
  const prev = S.room;
  S.room = room;
  // 确认已被服务端接受后清空本地标记，下一次（如新玩家进房）需要重新确认时可正常弹窗。
  const selfNow = selfRoomPlayer();
  if (selfNow && selfNow.locationConfirmed) S.locationConfirmSent = false;
  if (room.competitionId) S.competitionId = room.competitionId;
  showView('room');
  if (room.status === 'dissolved') {
    toast('房间已解散', true);
    log('房间已解散');
    closeSocket();
    setTimeout(() => {
      clearRoomState();
      showView('lobby');
      renderRecentRoom();
    }, 800);
    return;
  }
  if (!prev || prev.status !== room.status) {
    log(`房间状态：${STATUS_LABEL[room.status] || room.status}`);
  }
  if (room.status === 'between_rounds') {
    S.lastResult = S.lastResult;
  }
  if (room.status === 'waiting') {
    S.game = null;
    S.selectedCard = null;
  }
  renderRoom();
  maybeAutoReady();
  syncLocationConfirmUI();
}

// onRoomSnapshot 用一条消息原子恢复房间与牌局，避免多条消息到达顺序影响渲染。
function onRoomSnapshot(snapshot) {
  if (!snapshot || !snapshot.room) return;
  onRoomState(snapshot.room);
  if (snapshot.room.status === 'dissolved') return;
  if (snapshot.hasGame) {
    S.game = snapshot.game;
    S.lastUpdate = Date.now();
    if (S.modalAction) closeModal();
    renderRoom();
    autoAct();
  }
  if (snapshot.hasResult) {
    S.lastResult = snapshot.result;
    renderRoom();
    showResultModal(snapshot.result);
  }
}

function onLocationConflict(event) {
  const names = (event.nicknames || []).filter(Boolean);
  if (!names.length) return;
  const text = `检测到 ${names.join('、')} 位置相近，需确认后才能开局`;
  toast(text);
  log(text);
  syncLocationConfirmUI();
}

// onVoiceEvent 展示语音字幕并播放对应预设音频；无法播放时仅保留字幕提示。
function onVoiceEvent(event) {
  const id = Number(event.voiceId);
  if (!id) return;
  const name = event.nickname || playerName(Number(event.seat));
  const text = `${name}：${event.text || ''}`;
  log(text);
  toast(text);
  playVoice(id);
}

function playVoice(id) {
  try {
    if (voiceAudio) {
      voiceAudio.pause();
      voiceAudio = null;
    }
    const audio = new Audio(`audio/voice-${id}.m4a`);
    audio.volume = 0.9;
    voiceAudio = audio;
    const pending = audio.play();
    if (pending && pending.catch) pending.catch(() => {});
  } catch (_) {
    // 浏览器限制自动播放时忽略，字幕已经展示。
  }
}

function onGameStart(event) {
  S.game = null;
  S.lastResult = null;
  S.selectedCard = null;
  S.autoReadyKey = '';
  S.autoKey = '';
  S.autoLoop = 0;
  log(`第 ${event.currentRound} 局开始`);
  closeModal();
  renderRoom();
  toast(`第 ${event.currentRound} 局开始`);
}

function onGameState(game) {
  S.game = game;
  S.lastUpdate = Date.now();
  // 服务端超时会自动出牌/响应；旧的操作弹窗可能已失效，直接关闭避免提交过期选择。
  if (S.modalAction) closeModal();
  renderRoom();
  if (game.phase === 'finished') {
    S.selectedCard = null;
  }
  autoAct();
}

function onGameResult(result) {
  S.lastResult = result;
  const winner = result.reason === 'draw' ? '黄庄' : `${playerName(result.winnerSeat)} 胡牌`;
  const ting = (result.tingSeats || []).map((s) => playerName(s)).join('、');
  log(result.reason === 'draw'
    ? `本局黄庄，查叫座位：${ting || '无'}`
    : `${winner}（${result.winType === 'self_draw' ? '自摸' : '点炮'}）${ting ? `，含血战查叫：${ting}` : ''}`);
  renderRoom();
  showResultModal(result);
}

/* ============================== 渲染 ============================== */

function showView(name) {
  ['login', 'lobby', 'room'].forEach((v) => {
    const node = $('#' + v + '-view');
    if (node) node.classList.toggle('hidden', v !== name);
  });
}

function selfRoomPlayer() {
  if (!S.room || !S.room.players) return null;
  return S.room.players.find((p) => p.userId === S.session?.userId) || null;
}
function playerName(seat) {
  const roomPlayer = (S.room?.players || []).find((p) => Number(p.seat) === Number(seat));
  if (roomPlayer) return roomPlayer.nickname || roomPlayer.username || `玩家${Number(seat) + 1}`;
  const gamePlayer = (S.game?.players || []).find((p) => Number(p.seat) === Number(seat));
  if (gamePlayer) {
    const p = (S.room?.players || []).find((x) => x.userId === gamePlayer.userId);
    return p ? (p.nickname || p.username || `玩家${Number(seat) + 1}`) : `玩家${Number(seat) + 1}`;
  }
  return `玩家${Number(seat) + 1}`;
}
function totalDelta(seat) {
  return (S.room?.totalDeltas || [])[Number(seat)] || 0;
}

// locationConflictPlayers 返回当前处于位置相近关系中的玩家。
function locationConflictPlayers() {
  const ids = new Set();
  for (const pair of S.room?.locationConflicts || []) {
    if (pair.userIdA) ids.add(pair.userIdA);
    if (pair.userIdB) ids.add(pair.userIdB);
  }
  return (S.room?.players || []).filter((p) => ids.has(p.userId));
}

// selfNeedsLocationConfirm 判断本人是否需要完成位置相近的二次确认。
function selfNeedsLocationConfirm() {
  const self = selfRoomPlayer();
  if (!self || self.locationConfirmed) return false;
  return locationConflictPlayers().some((p) => p.userId === self.userId);
}

function confirmLocation() {
  if (!selfNeedsLocationConfirm()) return;
  if (!sendOp(OP_LOCATION_CONFIRM, {})) return;
  S.locationConfirmSent = true;
  const modal = $('#modal-root .modal');
  if (modal) {
    modal.innerHTML = '<h2>已提交确认</h2><div class="modal-sub">等待其他玩家确认后自动开局。</div>';
  }
  renderLocationWarning();
}

function renderRoom() {
  if (!S.room) return;
  $('#room-code').textContent = S.room.roomId || S.roomId || '------';
  const statusNode = $('#room-status');
  statusNode.textContent = STATUS_LABEL[S.room.status] || S.room.status;
  statusNode.className = 'pill ' + (S.room.status === 'playing' ? 'playing'
    : S.room.status === 'between_rounds' ? 'between'
    : S.room.status === 'dissolved' ? 'dissolved' : '');
  $('#room-round').textContent = String(S.room.currentRound || (S.game ? S.game.round || 0 : 0) || 0);
  $('#room-rounds').textContent = String(S.room.rounds || 1);
  $('#room-mode').textContent = S.room.gameMode || '';
  $('#room-competition').textContent = S.competitionId ? '· 比赛 ' + S.competitionId : '';

  const self = selfRoomPlayer();
  const isOwner = self && S.room.ownerId === S.session.userId;
  $('#btn-dissolve').classList.toggle('hidden', !isOwner);
  $('#btn-auto').textContent = S.auto ? '托管：开' : '托管：关';
  $('#btn-auto').classList.toggle('primary', S.auto);

  renderPlayersPanel();
  renderTotalDeltas();
  renderRulesSummary();
  renderTable();
  renderReadyBar();
  syncLocationConfirmUI();
  renderLog();
  updateDeadlines();
}

function renderPlayersPanel() {
  const box = $('#players-panel');
  const players = [...(S.room?.players || [])].sort((a, b) => Number(a.seat) - Number(b.seat));
  if (!players.length) { box.innerHTML = '<div class="muted">暂无玩家</div>'; return; }
  const conflictIDs = new Set();
  for (const pair of S.room?.locationConflicts || []) {
    if (pair.userIdA) conflictIDs.add(pair.userIdA);
    if (pair.userIdB) conflictIDs.add(pair.userIdB);
  }
  box.innerHTML = players.map((p) => {
    const delta = totalDelta(p.seat);
    const self = p.userId === S.session?.userId;
    const tags = [];
    if (S.room.ownerId === p.userId) tags.push('<span class="tag owner">房主</span>');
    if (p.ready) tags.push('<span class="tag ready">已准备</span>');
    if (conflictIDs.has(p.userId)) {
      tags.push(p.locationConfirmed
        ? '<span class="tag ready">已确认</span>'
        : '<span class="tag warn">待确认</span>');
    }
    if (self) tags.push('<span class="tag">我</span>');
    return `<div class="player-row ${self ? 'self' : ''}">
      <div class="player-seat">${Number(p.seat) + 1}</div>
      <div class="player-main">
        <div class="player-name">${esc(p.nickname || p.username || '玩家')}</div>
        <div class="player-tags">${tags.join('')}</div>
      </div>
      <div class="player-delta ${deltaClass(delta)}">${fmtDelta(delta)}</div>
    </div>`;
  }).join('');
}

function renderTotalDeltas() {
  const box = $('#total-deltas');
  const players = [...(S.room?.players || [])].sort((a, b) => Number(a.seat) - Number(b.seat));
  box.innerHTML = players.map((p) => {
    const delta = totalDelta(p.seat);
    return `<div class="total-row"><span>${esc(p.nickname || p.username || '玩家')}</span><b class="${deltaClass(delta)}">${fmtDelta(delta)}</b></div>`;
  }).join('') || '<div class="muted">--</div>';
}

function rulesText(rules) {
  if (!rules) return '<div class="muted">默认规则</div>';
  const parts = [];
  parts.push(`底分 <b>${rules.baseScore || 0}</b>（${Number(rules.baseMode) === 2 ? '不加底' : '加底'}）`);
  parts.push(`封顶 <b>${rules.scoreCap || 0}</b>`);
  parts.push(`恰乱 <b>${QIA_LUAN_LABEL[Number(rules.qiaLuanMode)] || '默认'}</b>`);
  if (rules.selfDrawDouble) parts.push('自摸翻倍');
  if (rules.discardPayAll) parts.push('放炮包赔');
  const specials = (rules.specialPlays || []).map((v) => (SPECIAL_PLAYS.find(([x]) => Number(x) === Number(v)) || [0, ''])[1]).filter(Boolean);
  if (specials.length) parts.push('特殊：' + specials.join('、'));
  return parts.map((x) => `<div>${x}</div>`).join('');
}

function renderRulesSummary() {
  $('#rules-summary').innerHTML = rulesText(S.room?.rules);
}

function renderLog() {
  const box = $('#log-list');
  if (!box) return;
  box.innerHTML = S.logs.map((x) => `<div class="log-item"><span class="time">${x.time}</span>${esc(x.message)}</div>`).join('')
    || '<div class="muted">暂无动态</div>';
}

function meldEl(meld) {
  const kind = Number(meld.kind);
  // 比牌整列是独立吃列且无来源座位，展示为「比」。
  const label = kind === 5 && Number(meld.fromSeat) === -1 ? '比' : (MELD_LABEL[kind] || '?');
  const cards = (meld.cards || []).map((c) => cardEl(c, { small: true, static: true })).join('');
  return `<div class="meld"><span class="meld-label">${label}</span>${cards}</div>`;
}

function cardEl(card, options = {}) {
  const suit = Number(card.suit);
  const key = cardKey(card);
  const selected = !options.noSelect && S.selectedCard && cardKey(S.selectedCard) === key;
  // 红牌规则：点数为 2、7、10 的牌是红色，不论大小写；其余均为黑色。
  const isRed = [2, 7, 10].includes(Number(card.rank));
  const cls = ['card', suit === 2 ? 'upper' : 'lower'];
  if (isRed) cls.push('red');
  if (options.small) cls.push('small');
  if (options.static) cls.push('card-static');
  if (selected) cls.push('selected');
  if (options.recommended) cls.push('recommended');
  const data = options.static ? '' : `data-card="${key}" data-suit="${suit}" data-rank="${Number(card.rank)}"`;
  const badge = options.recommended ? '<span class="rec-badge">荐</span>' : '';
  // 牌河角标：翻=系统自动过的翻牌，打=玩家主动打出的牌。
  const corner = options.corner
    ? `<span class="card-corner ${options.cornerClass || ''}">${esc(options.corner)}</span>`
    : '';
  // 牌面直接用数字本身区分大小写：小写 一~十，大写 壹~拾。
  const rankText = (suit === 2 ? RANKS_UPPER : RANKS)[Number(card.rank)] || card.rank;
  return `<div class="${cls.join(' ')}" ${data}>${badge}${corner}<span class="card-rank">${rankText}</span></div>`;
}

// 手牌按点数分列：同点牌同列，小写在上、大写在下，便于辨认对子与坎。
function handColumnsHTML(cards, renderCard) {
  const groups = new Map();
  for (const card of cards) {
    const rank = Number(card.rank);
    if (!groups.has(rank)) groups.set(rank, []);
    groups.get(rank).push(card);
  }
  return [...groups.keys()].sort((a, b) => a - b).map((rank) => {
    const column = groups.get(rank).sort((a, b) => Number(a.suit) - Number(b.suit));
    return `<div class="hand-col">${column.map(renderCard).join('')}</div>`;
  }).join('');
}

function recommendation() {
  return S.game?.recommendation || null;
}

function sameCardSet(a, b) {
  return (a || []).map(cardKey).sort().join('|') === (b || []).map(cardKey).sort().join('|');
}

function recommendedCard() {
  const rec = recommendation();
  return rec?.action === 'discard' ? rec.card : null;
}

// mergedPlayers 把 GameState.table 的公共牌河/副露合并进 players。
// 协议 v3 起公共信息只在 table 中下发；旧服务端无 table 时回退到 players 内联字段。
function mergedPlayers(g) {
  const table = new Map();
  for (const seat of g?.table?.seats || []) table.set(Number(seat.seat), seat);
  return (g?.players || []).map((p) => {
    const shared = table.get(Number(p.seat));
    if (!shared) return p;
    return {
      ...p,
      melds: shared.melds || [],
      discards: shared.discards || [],
      discardTags: shared.discardTags || [],
      exposedDraws: shared.exposedDraws || [],
    };
  });
}

function renderTable() {
  const show = S.game && (S.room?.status === 'playing' || S.room?.status === 'between_rounds');
  $('#table-empty').classList.toggle('hidden', !!show);
  $('#table').classList.toggle('hidden', !show);
  if (!show) return;

  const g = S.game;
  const selfSeat = Number(g.selfSeat);
  const players = mergedPlayers(g);
  const opponents = players
    .filter((p) => Number(p.seat) !== selfSeat)
    .sort((a, b) => Number(a.seat) - Number(b.seat));
  const left = opponents.find((p) => (Number(p.seat) - selfSeat + 3) % 3 === 1) || opponents[0];
  const right = opponents.find((p) => (Number(p.seat) - selfSeat + 3) % 3 === 2) || opponents[1];

  renderOpponent($('#seat-left'), left);
  renderOpponent($('#seat-right'), right);

  $('#center-info').innerHTML = `第 <b>${S.room?.currentRound || g.round || 0}</b> 局 · ${PHASE_LABEL[g.phase] || g.phase} · 余牌 <b>${g.wallRemain ?? 0}</b>`;
  $('#last-discard').innerHTML = (g.lastDiscard || []).length
    ? (g.lastDiscard || []).map((c) => cardEl(c, { static: true })).join('')
    : '<span class="muted">--</span>';
  $('#exposed-card').innerHTML = g.exposedWallCard
    ? cardEl(g.exposedWallCard, { static: true })
    : '<span class="muted">--</span>';
  $('#circle-card').innerHTML = g.circleCard
    ? cardEl(g.circleCard, { static: true })
    : '<span class="muted">--</span>';
  $('#center-meta').innerHTML = centerMetaHtml(Date.now());

  const selfPlayer = players.find((p) => Number(p.seat) === selfSeat);
  const exposedDraws = selfPlayer?.exposedDraws || [];
  const myTurn = g.phase === 'playing' && Number(g.currentSeat) === selfSeat;
  const rec = recommendation();
  const recDiscard = rec?.action === 'discard' ? rec.card : null;
  // 翻牌不再需要手动打出，轮到自己时直接选择手牌。
  const canDiscardHand = myTurn;
  const declareHint = g.phase === 'declaring'
    ? (selfPlayer?.declareResponded ? '已表态，等待其他玩家…'
      : (g.selfCanDeclareBao ? '已下叫，可选择爆牌（叫牌）' : '本局不满足爆牌条件'))
    : '';
  $('#self-head').innerHTML = `
    <div>
      <span class="self-name">${esc(playerName(selfSeat))}</span>
      ${selfPlayer?.isDealer ? '<span class="tag dealer">庄</span>' : ''}
      ${selfPlayer?.bao ? '<span class="tag warn">爆牌</span>' : ''}
      ${g.phase === 'declaring' && selfPlayer?.declareResponded ? '<span class="tag">已表态</span>' : ''}
      ${selfPlayer?.out ? '<span class="tag out">已胡退出</span>' : ''}
      <span class="hand-count">手牌 ${(g.selfHand || []).length} 张 · 翻牌 ${exposedDraws.length} 张 · 累计 ${fmtDelta(totalDelta(selfSeat))}</span>
    </div>
    <div class="turn-hint">${declareHint || (myTurn ? (S.auto ? '托管中，自动出牌' : '轮到你打牌（超时自动出牌）') : '')}</div>`;
  $('#self-melds').innerHTML = (selfPlayer?.melds || []).map(meldEl).join('');
  // 翻牌与打牌按顺序合并展示，用「翻」「打」角标区分。
  $('#self-river').innerHTML = riverEls(selfPlayer, '牌河');

  const hand = sortCards(g.selfHand || []);
  $('#self-hand').innerHTML = hand.length
    ? handColumnsHTML(hand, (c) => cardEl(c, {
      static: !canDiscardHand,
      noSelect: !canDiscardHand,
      recommended: !!recDiscard && cardKey(c) === cardKey(recDiscard),
    }))
    : '<span class="muted">无手牌</span>';
  const bindSelectable = (selector) => {
    $$(selector).forEach((node) => {
      node.addEventListener('click', () => {
        const suit = Number(node.dataset.suit);
        const rank = Number(node.dataset.rank);
        const already = S.selectedCard && Number(S.selectedCard.suit) === suit && Number(S.selectedCard.rank) === rank;
        S.selectedCard = already ? null : { suit, rank };
        renderTable();
      });
    });
  };
  if (canDiscardHand) bindSelectable('#self-hand .card[data-card]');

  renderActions();
}

function renderOpponent(node, player) {
  if (!player) { node.innerHTML = ''; return; }
  const g = S.game;
  const active = (g.phase === 'playing' || g.phase === 'claiming') && Number(g.currentSeat) === Number(player.seat);
  const tags = [];
  if (player.isDealer) tags.push('<span class="tag dealer">庄</span>');
  if (player.bao) tags.push('<span class="tag warn">爆</span>');
  if (player.out) tags.push('<span class="tag out">已胡</span>');
  node.innerHTML = `<div class="opponent ${active ? 'active' : ''}">
    <div class="op-head">
      <span class="op-name">${esc(playerName(player.seat))}</span>
      <span class="muted">${fmtDelta(totalDelta(player.seat))}</span>
    </div>
    <div class="op-sub">手牌 ${player.handCount ?? 0} 张 ${tags.join('')}</div>
    <div class="melds">${(player.melds || []).map(meldEl).join('')}</div>
    <div class="discards">${riverEls(player, '牌河')}</div>
  </div>`;
}

// riverItems 把牌河中的打牌和翻牌按时间顺序合并：历史牌按 discardTags 标记，
// 当前仍在响应窗口里的翻牌永远排在最后。
function riverItems(player) {
  const cards = player?.discards || [];
  const tags = player?.discardTags || [];
  const items = cards.map((card, i) => ({
    card,
    tag: tags[i] === 'flip' ? 'flip' : 'discard',
  }));
  (player?.exposedDraws || []).forEach((card) => items.push({ card, tag: 'flip' }));
  return items;
}

// riverEls 渲染某位玩家的牌河；吃碰砍招垅形成的明牌组由 melds 单独展示。
function riverEls(player, label) {
  const items = riverItems(player);
  if (!items.length) return `<span class="muted">${label}：无</span>`;
  return `<span class="discard-label">${label}</span>${items.map(({ card, tag }) =>
    cardEl(card, {
      small: true,
      static: true,
      corner: tag === 'flip' ? '翻' : '打',
      cornerClass: tag,
    })).join('')}`;
}

function actionButton(label, handler, cls = '', recommended = false) {
  return `<button class="btn small ${cls}${recommended ? ' recommended' : ''}" data-action="${handler}">${label}${recommended ? '<span class="rec-badge">推荐</span>' : ''}</button>`;
}

function renderActions() {
  const box = $('#self-actions');
  const g = S.game;
  if (!g) { box.innerHTML = ''; return; }
  if (g.phase === 'finished') {
    box.innerHTML = '<span class="muted">本局已结束，等待结算与准备</span>';
    return;
  }
  const selfSeat = Number(g.selfSeat);
  const buttons = [];
  const opts = g.claimOptions;
  const rec = recommendation();
  const recAction = rec?.action || '';
  const isRec = (action) => recAction === action;

  if (g.drawAckRequired) {
    // 翻牌可胡/碰/招/吃时先操作；过牌后由系统自动打入牌河，不需要手动出牌。
    if (opts?.canHu) buttons.push(actionButton('胡', 'hu', 'primary', isRec('claim_hu')));
    if (opts?.canPeng) buttons.push(actionButton('碰', 'peng', '', isRec('claim_peng')));
    if (opts?.canZhao) buttons.push(actionButton('招', 'zhao', '', isRec('claim_zhao')));
    if (opts?.canChi) buttons.push(actionButton('吃', 'chi', '', isRec('claim_chi')));
    if (opts?.mustClaim) {
      buttons.push('<span class="turn-hint">必须碰/招</span>');
    } else {
      buttons.push(actionButton('过', 'pass', '', isRec('pass')));
    }
  } else if (g.phase === 'declaring') {
    const selfPlayer = mergedPlayers(g).find((p) => Number(p.seat) === selfSeat);
    if (selfPlayer?.declareResponded) {
      buttons.push('<span class="muted">已表态，等待其他玩家…</span>');
    } else {
      if (g.selfCanDeclareBao) buttons.push(actionButton('爆牌（叫牌）', 'declarebao', 'primary', isRec('declare_bao')));
      buttons.push(actionButton('不爆', 'pass', '', isRec('pass')));
    }
  } else if (g.phase === 'claiming' && opts) {
    if (opts.canHu) buttons.push(actionButton('胡', 'hu', 'primary', isRec('claim_hu')));
    if (opts.canPeng) buttons.push(actionButton('碰', 'peng', '', isRec('claim_peng')));
    if (opts.canZhao) buttons.push(actionButton('招', 'zhao', '', isRec('claim_zhao')));
    if (opts.canChi) buttons.push(actionButton('吃', 'chi', '', isRec('claim_chi')));
    if (!opts.mustClaim) buttons.push(actionButton('过', 'pass', '', isRec('pass')));
    if (opts.mustClaim) buttons.push('<span class="turn-hint">必须响应</span>');
  } else if (g.phase === 'playing' && Number(g.currentSeat) === selfSeat) {
    if (g.selfCanSpecialWin) buttons.push(actionButton('自摸胡', 'selfwin', 'primary', isRec('self_draw_win')));
    (g.selfQuadCards || []).forEach((card) => {
      const recommended = isRec('declare_quad') && rec?.card && cardKey(rec.card) === cardKey(card);
      buttons.push(`<button class="btn small${recommended ? ' recommended' : ''}" data-action="quad" data-suit="${Number(card.suit)}" data-rank="${Number(card.rank)}">招/垅 ${cardText(card)}${recommended ? '<span class="rec-badge">推荐</span>' : ''}</button>`);
    });
    const discardCard = selfDiscardCandidate();
    const discardRecommended = isRec('discard');
    buttons.push(`<button class="btn small primary${discardRecommended ? ' recommended' : ''}" data-action="discard">打牌${discardCard ? '：' + cardText(discardCard) : ''}${discardRecommended ? '<span class="rec-badge">推荐</span>' : ''}</button>`);
  } else {
    buttons.push(`<span class="muted">等待 ${esc(playerName(g.currentSeat))} …</span>`);
  }
  if (rec?.reason) {
    buttons.push(`<span class="turn-hint recommend-reason">推荐：${esc(rec.reason)}</span>`);
  }
  box.innerHTML = buttons.join('');

  box.querySelectorAll('[data-action]').forEach((node) => {
    node.addEventListener('click', () => {
      const action = node.dataset.action;
      if (action === 'discard') return discardSelected();
      if (action === 'selfwin') return sendOp(OP_SELF_WIN);
      if (action === 'hu') return sendOp(OP_HU);
      if (action === 'peng') return sendOp(OP_PENG);
      if (action === 'zhao') return sendOp(OP_ZHAO);
      if (action === 'pass') return sendOp(OP_PASS);
      if (action === 'declarebao') return sendOp(OP_DECLARE_BAO);
      if (action === 'chi') return openChiModal();
      if (action === 'quad') {
        return sendOp(OP_QUAD, { card: { suit: Number(node.dataset.suit), rank: Number(node.dataset.rank) } });
      }
      return undefined;
    });
  });
}

function renderReadyBar() {
  const bar = $('#ready-bar');
  const status = S.room?.status;
  const visible = status === 'waiting' || status === 'between_rounds';
  bar.classList.toggle('hidden', !visible);
  if (!visible) return;
  const players = S.room?.players || [];
  const self = selfRoomPlayer();
  const round = Number(S.room.currentRound || 0);
  const locationPending = Number(S.room.locationConfirmPending || 0) > 0;
  $('#ready-text').textContent = locationPending
    ? '检测到位置相近，确认后才能开局'
    : (status === 'between_rounds'
      ? `第 ${round} 局结束，所有人准备后开启第 ${round + 1} 局`
      : (round === 0 ? '等待所有玩家准备开始本场' : '等待所有玩家准备'));
  $('#ready-players').innerHTML = players.map((p) =>
    `<span class="ready-chip ${p.ready ? 'ready' : ''}">${esc(p.nickname || p.username || '玩家')}${p.ready ? ' ✓' : ''}</span>`
  ).join('');
  const btn = $('#btn-ready');
  btn.textContent = self?.ready ? '取消准备' : '准备';
  btn.classList.toggle('primary', !self?.ready);
  btn.classList.toggle('ghost', !!self?.ready);
}

// renderLocationWarning 渲染房间内的位置相近横幅；只展示昵称。
function renderLocationWarning() {
  const box = $('#location-warning');
  if (!box) return;
  const status = S.room?.status;
  const pending = Number(S.room?.locationConfirmPending || 0);
  const visible = pending > 0 && (status === 'waiting' || status === 'between_rounds');
  box.classList.toggle('hidden', !visible);
  if (!visible) return;

  const involved = locationConflictPlayers();
  const self = selfRoomPlayer();
  const nameOf = (p) => p.nickname || p.username || '玩家';
  const text = $('#location-warning-text');
  if (self && !self.locationConfirmed && involved.some((p) => p.userId === self.userId)) {
    const others = involved.filter((p) => p.userId !== self.userId).map(nameOf).join('、') || '—';
    text.textContent = `检测到与您位置相近的玩家：${others}，确认后才能开局`;
  } else if (S.locationConfirmSent) {
    text.textContent = '已提交确认，等待其他玩家确认…';
  } else {
    text.textContent = `检测到 ${involved.map(nameOf).join('、')} 位置相近，等待确认后才能开局`;
  }
  const btn = $('#btn-location-confirm');
  if (btn) btn.classList.toggle('hidden', !selfNeedsLocationConfirm() || S.locationConfirmSent);
}

// syncLocationConfirmUI 根据服务端状态打开/关闭本人确认弹窗，并刷新横幅。
// formatLatLng 把经纬度格式化为约百米精度的位置文本。
function formatLatLng(loc) {
  const lat = Number(loc?.lat);
  const lng = Number(loc?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  return `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
}

// haversineMeters 计算两点距离（米），用于展示“距您约多少米”。
function haversineMeters(a, b) {
  const rad = (v) => (v * Math.PI) / 180;
  const dLat = rad(Number(b.lat) - Number(a.lat));
  const dLng = rad(Number(b.lng) - Number(a.lng));
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(Number(a.lat))) * Math.cos(rad(Number(b.lat))) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

function syncLocationConfirmUI() {
  renderLocationWarning();
  const need = selfNeedsLocationConfirm();
  if (need && !S.locationModalOpen) {
    const self = selfRoomPlayer();
    const locations = new Map((S.room?.conflictLocations || []).map((l) => [l.userId, l]));
    const selfLoc = self ? locations.get(self.userId) : null;
    const rows = locationConflictPlayers().map((p) => {
      const name = p.nickname || p.username || '玩家';
      const l = locations.get(p.userId);
      let detail = '位置未知';
      if (l) {
        const coord = formatLatLng(l);
        if (self && p.userId === self.userId) {
          detail = `我的位置：${coord}`;
        } else if (selfLoc) {
          detail = `${coord}（距您约 ${Math.round(haversineMeters(selfLoc, l))} 米）`;
        } else {
          detail = coord;
        }
      }
      return `<li><b>${esc(name)}</b><span>${esc(detail)}</span></li>`;
    }).join('');
    openModal(`<div class="modal-mask"><div class="modal">
      <h2>位置相近提示</h2>
      <div class="modal-sub">检测到以下玩家位置相近，请确认后继续本局：</div>
      <ul class="location-list">${rows}</ul>
      <div class="modal-actions">
        <button class="btn ghost" data-location-leave>退出房间</button>
        <button class="btn primary" data-location-confirm>确认继续</button>
      </div>
    </div></div>`, { locked: true });
    S.locationModalOpen = true;
    const confirmBtn = $('#modal-root [data-location-confirm]');
    if (confirmBtn) confirmBtn.addEventListener('click', confirmLocation);
    const leaveBtn = $('#modal-root [data-location-leave]');
    if (leaveBtn) leaveBtn.addEventListener('click', leaveRoom);
  } else if (!need && S.locationModalOpen) {
    closeModal();
  }
}

function updateDeadlines() {
  const now = Date.now();
  const roomDeadline = Number(S.room?.actionDeadlineAt || 0) * 1000;
  const roomNode = $('#room-deadline');
  if (roomDeadline > now) {
    roomNode.textContent = `房间 ${fmtCountdown(roomDeadline - now)} 后自动解散`;
  } else {
    roomNode.textContent = '';
  }
  if (S.game) $('#center-meta').innerHTML = centerMetaHtml(now);
}

// centerMetaHtml 同时用于整表渲染和 500ms 倒计时刷新，保留“当前/打牌”信息。
function centerMetaHtml(now) {
  const g = S.game;
  if (!g) return '';
  const turn = g.phase === 'declaring'
    ? '爆牌声明中'
    : (g.phase === 'playing' || g.phase === 'claiming'
      ? `当前：${esc(playerName(g.currentSeat))}` : '本局结束');
  const discardSeat = g.lastDiscardSeat != null && (g.lastDiscard || []).length
    ? `打牌：${esc(playerName(g.lastDiscardSeat))}` : '';
  return `<span>${turn}</span><span>${discardSeat}</span>${deadlineSpan(now)}`;
}

// deadlineSpan 适配服务端新增的自由出牌超时：响应/行动共用 claim_deadline_ms。
function deadlineSpan(now) {
  const g = S.game;
  if (g?.phase === 'declaring') {
    const expire = Number(g.declareDeadlineMs || 0);
    if (!expire) return '';
    if (expire > now) {
      return `<span class="countdown">声明倒计时 ${fmtCountdown(expire - now)} · 超时视为不爆</span>`;
    }
    return '<span class="countdown">等待超时自动处理…</span>';
  }
  const deadline = Number(g?.claimDeadlineMs || 0);
  if (!deadline || (g.phase !== 'claiming' && g.phase !== 'playing')) return '';
  const selfTurn = g.phase === 'playing' && Number(g.currentSeat) === Number(g.selfSeat);
  if (deadline > now) {
    const label = g.phase === 'claiming' ? '响应倒计时' : '行动倒计时';
    return `<span class="countdown">${label} ${fmtCountdown(deadline - now)}${selfTurn ? ' · 超时自动出牌' : ''}</span>`;
  }
  return '<span class="countdown">等待超时自动处理…</span>';
}

function fmtCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ============================== 操作 ============================== */

function selfDiscardCandidate() {
  return S.selectedCard || recommendedCard();
}

function discardSelected() {
  const card = selfDiscardCandidate();
  if (!card) return toast('请先选择一张牌', true);
  if (sendOp(OP_DISCARD, { card: { suit: Number(card.suit), rank: Number(card.rank) } })) {
    S.selectedCard = null;
    setTimeout(renderTable, 0);
  }
}

function toggleReady() {
  const self = selfRoomPlayer();
  if (!self) return;
  setStored('autoReadyKey', null);
  sendOp(OP_READY, { ready: !self.ready });
}

function sendChi(option, compare) {
  const payload = { cards: [option.first, option.second] };
  if (compare) payload.compareCards = compare.cards || [];
  return sendOp(OP_CHI, payload);
}

function openCompareModal(option) {
  const compares = option.compareOptions || [];
  const rec = recommendation();
  const recCompare = rec?.action === 'claim_chi' ? rec.compareCards : null;
  const html = `<div class="modal-mask"><div class="modal">
    <h2>选择比牌列</h2>
    <div class="modal-sub">手牌中与舍牌同面的牌可组成多列，请选择一列整列移入明牌</div>
    <div class="hands-grid">${compares.map((compare, i) => {
      const recommended = !!recCompare && sameCardSet(compare.cards || [], recCompare);
      return `<div class="hand-row${recommended ? ' recommended' : ''}" data-compare="${i}" style="cursor:pointer">
        <span class="hand-label">比牌 ${i + 1}${recommended ? ' · 推荐' : ''}</span>
        <div class="hand-cards">${(compare.cards || []).map((card) => cardEl(card, { static: true })).join('')}</div>
      </div>`;
    }).join('')}</div>
    <div class="modal-actions"><button class="btn ghost" data-close>取消</button></div>
  </div></div>`;
  openModal(html);
  S.modalAction = true;
  $$('#modal-root [data-compare]').forEach((node) => {
    node.addEventListener('click', () => {
      const compare = compares[Number(node.dataset.compare)];
      closeModal();
      sendChi(option, compare);
    });
  });
}

function chooseChi(option) {
  const compares = option.compareOptions || [];
  if (compares.length === 0) return sendChi(option);
  if (compares.length === 1) return sendChi(option, compares[0]);
  return openCompareModal(option);
}

function openChiModal() {
  const opts = S.game?.claimOptions;
  if (!opts || !(opts.chiOptions || []).length) return;
  const options = opts.chiOptions;
  if (options.length === 1) {
    chooseChi(options[0]);
    return;
  }
  const rec = recommendation();
  const recCards = rec?.action === 'claim_chi' ? rec.cards : null;
  const html = `<div class="modal-mask"><div class="modal">
    <h2>选择吃法</h2>
    <div class="modal-sub">请选择要用手牌中哪两张与桌面牌组成吃</div>
    <div class="hands-grid">${options.map((o, i) => {
      const recommended = !!recCards && sameCardSet([o.first, o.second], recCards);
      return `<div class="hand-row${recommended ? ' recommended' : ''}" data-chi="${i}" style="cursor:pointer">
        <span class="hand-label">吃法 ${i + 1}${recommended ? ' · 推荐' : ''}${(o.compareOptions || []).length ? ' · 可比牌' : ''}</span>
        <div class="hand-cards">${cardEl(o.first, { static: true })}${cardEl(o.second, { static: true })}</div>
      </div>`;
    }).join('')}</div>
    <div class="modal-actions"><button class="btn ghost" data-close>取消</button></div>
  </div></div>`;
  openModal(html);
  S.modalAction = true;
  $$('#modal-root [data-chi]').forEach((node) => {
    node.addEventListener('click', () => {
      const option = options[Number(node.dataset.chi)];
      closeModal();
      chooseChi(option);
    });
  });
}

function toggleAuto() {
  S.auto = !S.auto;
  $('#btn-auto').textContent = S.auto ? '托管：开' : '托管：关';
  $('#btn-auto').classList.toggle('primary', S.auto);
  toast(S.auto ? '已开启托管，将自动打牌/响应' : '已关闭托管');
  if (S.auto) {
    maybeAutoReady();
    autoAct();
  }
}

function maybeAutoReady() {
  if (!S.auto) return;
  if (S.modal) return; // 结算弹窗展示期间不自动准备，避免瞬间开启下一局
  const status = S.room?.status;
  if (status !== 'waiting' && status !== 'between_rounds') return;
  const self = selfRoomPlayer();
  if (!self || self.ready) return;
  const key = `${status}-${S.room.currentRound}-${S.room.players.length}`;
  if (S.autoReadyKey === key) return;
  S.autoReadyKey = key;
  setTimeout(() => {
    if (!S.auto) return;
    const current = selfRoomPlayer();
    if (current && !current.ready && (S.room?.status === 'waiting' || S.room?.status === 'between_rounds')) {
      sendOp(OP_READY, { ready: true });
    }
  }, 700);
}

// sendRecommendedAction 优先执行服务端推荐；返回 false 时回退到旧的托管策略。
function sendRecommendedAction() {
  if (!S.auto) return false;
  const g = S.game;
  const rec = g?.recommendation;
  if (!rec || !rec.action) return false;
  // 同一状态若推荐动作被服务端拒绝，交给旧策略轮换候选，避免死循环。
  if ((Number(S.autoLoop) || 0) > 0) return false;
  const opts = g.claimOptions || {};
  switch (rec.action) {
    case 'claim_hu':
      return !!opts.canHu && sendOp(OP_HU);
    case 'claim_peng':
      return !!opts.canPeng && sendOp(OP_PENG);
    case 'claim_zhao':
      return !!opts.canZhao && sendOp(OP_ZHAO);
    case 'claim_chi': {
      if (!opts.canChi || !(rec.cards || []).length) return false;
      const option = (opts.chiOptions || []).find((o) => sameCardSet([o.first, o.second], rec.cards));
      if (!option) return false;
      const compares = option.compareOptions || [];
      let compare = null;
      if ((rec.compareCards || []).length) {
        compare = compares.find((c) => sameCardSet(c.cards || [], rec.compareCards)) || null;
      }
      if (!compare && compares.length === 1) compare = compares[0];
      if (compares.length && !compare) return false;
      return sendChi(option, compare);
    }
    case 'declare_bao':
      return !!g.selfCanDeclareBao && sendOp(OP_DECLARE_BAO);
    case 'pass':
      return !opts.mustClaim && sendOp(OP_PASS);
    case 'self_draw_win':
      return sendOp(OP_SELF_WIN);
    case 'declare_quad': {
      const card = rec.card;
      if (!card) return false;
      const quads = g.selfQuadCards || [];
      if (!quads.some((q) => cardKey(q) === cardKey(card))) return false;
      return sendOp(OP_QUAD, { card: { suit: Number(card.suit), rank: Number(card.rank) } });
    }
    case 'discard': {
      const card = rec.card;
      if (!card) return false;
      const legal = (g.selfHand || []).some((c) => cardKey(c) === cardKey(card));
      if (!legal) return false;
      return sendOp(OP_DISCARD, { card: { suit: Number(card.suit), rank: Number(card.rank) } });
    }
    default:
      return false;
  }
}

// autoDelay 托管操作的人类化延迟：1~3 秒随机，避免瞬间连续出牌。
function autoDelay() {
  return 1000 + Math.floor(Math.random() * 2000);
}

function autoAct() {
  if (!S.auto || !S.game) return;
  const g = S.game;
  if (g.phase === 'finished') return;
  const selfSeat = Number(g.selfSeat);
  const optsSig = g.claimOptions
    ? `${g.claimOptions.canHu?1:0}${g.claimOptions.canPeng?1:0}${g.claimOptions.canZhao?1:0}${g.claimOptions.canChi?1:0}${g.claimOptions.mustClaim?1:0}${(g.claimOptions.chiOptions || []).length}`
    : '-';
  const recSig = g.recommendation
    ? `${g.recommendation.action}:${g.recommendation.card ? cardKey(g.recommendation.card) : ''}:${(g.recommendation.cards || []).map(cardKey).join(',')}:${(g.recommendation.compareCards || []).map(cardKey).join(',')}`
    : '-';
  const selfPlayer = mergedPlayers(g).find((p) => Number(p.seat) === Number(g.selfSeat));
  const exposedDraws = selfPlayer?.exposedDraws || [];
  const key = `${g.phase}:${g.currentSeat}:${g.resultSeq || 0}:${(g.selfHand || []).length}:${exposedDraws.length}:${g.drawAckRequired ? 1 : 0}:${g.selfCanSpecialWin ? 1 : 0}:${g.selfCanDeclareBao ? 1 : 0}:${selfPlayer?.declareResponded ? 1 : 0}:${(g.lastDiscard || []).map(cardKey).join(',')}:${optsSig}:${recSig}`;
  if (S.autoKey === key) return;
  const hadKey = !!S.autoKey;
  S.autoKey = key;
  if (hadKey) S.autoLoop = 0;

  if (g.phase === 'declaring') {
    if (selfPlayer?.declareResponded) return;
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      if (sendRecommendedAction()) return;
      if (S.game?.selfCanDeclareBao) return sendOp(OP_DECLARE_BAO);
      return sendOp(OP_PASS);
    }, autoDelay());
    return;
  }
  if (g.drawAckRequired) {
    S.autoKey = key;
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      // 托管优先执行服务端推荐，推荐不可用时回退旧的固定优先级。
      if (sendRecommendedAction()) return;
      const opts = S.game?.claimOptions;
      if (opts?.canHu) return sendOp(OP_HU);
      if (opts?.canZhao) return sendOp(OP_ZHAO);
      if (opts?.canPeng) return sendOp(OP_PENG);
      if (opts?.canChi) {
        const list = opts.chiOptions || [];
        const o = list.find((item) => !(item.compareOptions || []).length) || list[0];
        if (o) return sendChi(o, (o.compareOptions || [])[0] || null);
      }
      if (!opts?.mustClaim) return sendOp(OP_PASS);
      return undefined;
    }, autoDelay());
    return;
  }
  if (g.phase === 'claiming' && g.claimOptions) {
    S.autoKey = key;
    const opts = g.claimOptions;
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      // 托管优先执行服务端推荐，推荐不可用时回退旧的固定优先级。
      if (sendRecommendedAction()) return;
      if (opts.canHu) return sendOp(OP_HU);
      if (opts.canPeng) return sendOp(OP_PENG);
      if (opts.canZhao) return sendOp(OP_ZHAO);
      if (opts.canChi) {
        const list = opts.chiOptions || [];
        // 优先选择无需比牌（不整列亮出）的吃法。
        const o = list.find((item) => !(item.compareOptions || []).length) || list[0];
        if (o) return sendChi(o, (o.compareOptions || [])[0] || null);
      }
      if (!opts.mustClaim) return sendOp(OP_PASS);
      return undefined;
    }, autoDelay());
    return;
  }
  if (g.phase === 'playing' && Number(g.currentSeat) === selfSeat) {
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      // 托管优先执行服务端推荐，推荐不可用时回退旧的固定优先级。
      if (sendRecommendedAction()) return;
      if (S.game?.selfCanSpecialWin) return sendOp(OP_SELF_WIN);
      const loop = Number(S.autoLoop) || 0;
      const quads = S.game?.selfQuadCards || [];
      if (quads.length) return sendOp(OP_QUAD, { card: quads[loop % quads.length] });
      const hand = sortCards(S.game?.selfHand || []);
      const counts = new Map();
      hand.forEach((c) => {
        const k = cardKey(c);
        counts.set(k, (counts.get(k) || 0) + 1);
      });
      const candidates = hand.filter((c) => (counts.get(cardKey(c)) || 0) < 3);
      const pool = candidates.length ? candidates : hand;
      const card = pool[loop % pool.length];
      if (card) return sendOp(OP_DISCARD, { card: { suit: Number(card.suit), rank: Number(card.rank) } });
      return undefined;
    }, autoDelay());
  }
}

/* ============================== 弹窗 ============================== */

function openModal(html, options = {}) {
  closeModal();
  const root = $('#modal-root');
  root.innerHTML = html;
  const mask = root.querySelector('.modal-mask');
  if (mask) {
    mask.addEventListener('click', (e) => { if (e.target === mask && !options.locked) closeModal(); });
  }
  root.querySelectorAll('[data-close]').forEach((node) => node.addEventListener('click', closeModal));
  S.modal = root.firstElementChild;
}

function closeModal() {
  $('#modal-root').innerHTML = '';
  S.modal = null;
  S.modalAction = false;
  S.locationModalOpen = false;
  if (S.auto) setTimeout(maybeAutoReady, 80);
}

function showResultModal(result) {
  const isDraw = result.reason === 'draw';
  // 本局是否已结束以结束态 GameState 为准：结算广播前服务端会先下发 phase=finished；
  // 血战中间胡牌时 phase 仍为 playing，应继续行牌。
  const roundEnd = S.game?.phase === 'finished' || result.finalRound
    || S.room?.status === 'between_rounds' || S.room?.status === 'waiting';
  const title = isDraw ? '黄庄结算' : (result.finalRound ? '本场结束' : '胡牌结算');
  const winnerName = isDraw ? '黄庄' : playerName(result.winnerSeat);
  const players = [...(S.room?.players || [])].sort((a, b) => Number(a.seat) - Number(b.seat));
  const deltas = result.deltas || [];
  const totals = (result.matchTotalDeltas && result.matchTotalDeltas.length)
    ? result.matchTotalDeltas : (result.totalDeltas || []);

  const playerRows = players.map((p) => {
    const seat = Number(p.seat);
    return `<tr>
      <td>${Number(p.seat) + 1}</td>
      <td>${esc(p.nickname || p.username || '玩家')}</td>
      <td class="${deltaClass(deltas[seat])}">${fmtDelta(deltas[seat])}</td>
      <td class="${deltaClass(totals[seat])}">${fmtDelta(totals[seat])}</td>
    </tr>`;
  }).join('');

  let hands = [];
  if (S.game?.phase === 'finished') {
    // v3 起结算不再重复下发 hands，改由结束态 GameState 组装（手牌 + 翻牌）。
    hands = mergedPlayers(S.game).map((p) => ({
      seat: p.seat,
      userId: p.userId,
      cards: [...(p.hand || []), ...(p.exposedDraws || [])],
    }));
  }
  const handRows = hands.length
    ? hands.map((h) => `<div class="hand-row">
        <span class="hand-label">${esc(playerName(h.seat))}</span>
        <div class="hand-cards">${(h.cards || []).length ? handColumnsHTML(sortCards(h.cards), (c) => cardEl(c, { static: true, small: true })) : '<span class="muted">无手牌</span>'}</div>
      </div>`).join('')
    : '<div class="muted">本局手牌未公示</div>';

  const patterns = isDraw ? [] : patternLabels(result);
  const pills = [];
  if (!isDraw) {
    pills.push(`<span class="score-pill">得分 <b>${result.points ?? 0}</b></span>`);
    if (result.tier) pills.push(`<span class="score-pill">台数 <b>${esc(result.tier)}</b></span>`);
    if (Number(result.redCount) > 0) pills.push(`<span class="score-pill">红牌 <b>${result.redCount}</b></span>`);
    if (result.bottomCard && Number(result.bottomCard.rank) > 0) {
      pills.push(`<span class="score-pill">底牌 <b>${cardText(result.bottomCard)}</b></span>`);
    }
  }
  const tingSeats = (result.tingSeats || []).map((seat) => playerName(seat));
  pills.push(`<span class="score-pill">第 <b>${result.round ?? S.room?.currentRound ?? 0}</b> / ${S.room?.rounds ?? 1} 局</span>`);
  if (tingSeats.length) pills.push(`<span class="score-pill">查叫 <b>${esc(tingSeats.join('、'))}</b></span>`);

  const nextRound = Number(result.round || 0) + 1;
  const html = `<div class="modal-mask"><div class="modal wide">
    <h2>${title}</h2>
    <div class="modal-sub">${isDraw
      ? '本局荒庄，按查叫结算'
      : `${esc(winnerName)} · ${result.winType === 'self_draw' ? '自摸' : '点炮'} · 胡数 ${result.huShu ?? 0} · 番数 ${result.fan ?? 0}${tingSeats.length ? ' · 含血战查叫' : ''}`}</div>
    <div class="result-score">${pills.join('')}</div>
    ${patterns.length ? `<h3 class="result-section-title">名堂</h3>
      <div class="pattern-list">${patterns.map((p) => `<span class="pattern-tag">${esc(p)}</span>`).join('')}</div>` : ''}
    <table class="table-simple">
      <thead><tr><th>座位</th><th>玩家</th><th>本局</th><th>场累计</th></tr></thead>
      <tbody>${playerRows}</tbody>
    </table>
    <h3 style="margin:16px 0 4px">所有人手牌</h3>
    <div class="hands-grid">${handRows}</div>
    <div class="modal-actions">
      <button class="btn" data-close>关闭</button>
      ${!roundEnd ? '<span class="muted">血战继续，等待其他玩家行牌</span>' :
        result.finalRound ? '<span class="muted">本场已结束，回到准备阶段后可开始下一场</span>' :
        `<button class="btn primary" data-ready-next>准备第 ${nextRound} 局</button>`}
    </div>
  </div></div>`;

  openModal(html, { locked: false });
  const opened = S.modal;
  const readyBtn = $('#modal-root [data-ready-next]');
  if (readyBtn) {
    readyBtn.addEventListener('click', () => {
      closeModal();
      const self = selfRoomPlayer();
      if (self && !self.ready) sendOp(OP_READY, { ready: true });
    });
  }
  if (S.auto) {
    const dwell = roundEnd ? 6000 : 1500;
    setTimeout(() => { if (S.modal === opened) closeModal(); }, dwell);
  }
}

// patternLabels 把结算里的名堂标识转成中文并按顺序去重；自摸等信息以胜负类型兜底。
function patternLabels(result) {
  const labels = [];
  const seen = new Set();
  const add = (label) => {
    if (label && !seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  };
  for (const p of result.patterns || []) add(PATTERN_LABEL[p] || p);
  if (result.winType === 'self_draw') add(PATTERN_LABEL.self_draw);
  if (result.qiaHu) add(PATTERN_LABEL.qia_hu);
  if (result.luanHu) add(PATTERN_LABEL.luan_hu);
  if (result.special) add(PATTERN_LABEL[result.special] || result.special);
  if (result.baoType) add(result.baoType);
  return labels;
}

function showConfirm(text, onOk) {
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>确认</h2><div class="modal-sub">${esc(text)}</div>
    <div class="modal-actions">
      <button class="btn ghost" data-close>取消</button>
      <button class="btn primary" data-ok>确定</button>
    </div></div></div>`);
  $('#modal-root [data-ok]').addEventListener('click', () => { closeModal(); onOk(); });
}

// showVoiceModal 展示预设语音列表，点击即发送到房间。
function showVoiceModal() {
  const items = VOICE_PRESETS.map((preset) => `<button class="voice-item" data-voice="${preset.id}">
    <span class="voice-index">${preset.id}</span>
    <span class="voice-text">${esc(preset.text)}</span>
  </button>`).join('');
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>语音</h2>
    <div class="modal-sub">选择一条常用语音，房间内所有人都会听到</div>
    <div class="voice-grid">${items}</div>
    <div class="modal-actions"><button class="btn ghost" data-close>关闭</button></div>
  </div></div>`);
  $$('#modal-root [data-voice]').forEach((node) => {
    node.addEventListener('click', () => {
      if (sendOp(OP_VOICE, { voiceId: Number(node.dataset.voice) })) closeModal();
    });
  });
}

/* ============================== 商城 ============================== */

function diamondTotal(product) {
  return Number(product.diamonds || 0) + Number(product.bonusDiamonds || 0);
}

async function refreshShopBalance() {
  const node = $('#lobby-diamonds');
  if (!node || !S.session) return;
  try {
    const res = await rpc('shop_wallet_get', 'GetWalletRequest', 'GetWalletResponse', {});
    node.textContent = `钻石 ${Number((res.wallet || {}).diamonds || 0)}`;
  } catch (err) {
    node.textContent = '钻石 --';
  }
}

let shopTab = 'recharge';

async function showShopModal(tab) {
  if (tab) shopTab = tab;
  openModal(`<div class="modal-mask"><div class="modal wide">
    <h2>商城</h2>
    <div class="modal-sub">充值钻石，或使用钻石购买道具</div>
    <div id="shop-body" class="muted">加载中…</div>
    <div class="modal-actions"><button class="btn ghost" data-close>关闭</button></div>
  </div></div>`);
  try {
    const [walletRes, rechargeRes, itemRes, inventoryRes] = await Promise.all([
      rpc('shop_wallet_get', 'GetWalletRequest', 'GetWalletResponse', {}),
      rpc('shop_products_list', 'ListShopProductsRequest', 'ListShopProductsResponse', { kind: 'recharge' }),
      rpc('shop_products_list', 'ListShopProductsRequest', 'ListShopProductsResponse', { kind: 'item' }),
      rpc('shop_items_list', 'ListInventoryRequest', 'ListInventoryResponse', {}),
    ]);
    renderShop(
      walletRes.wallet || {},
      rechargeRes.products || [],
      itemRes.products || [],
      inventoryRes.items || [],
    );
  } catch (err) {
    const body = $('#shop-body');
    if (body) body.textContent = err.message || '加载失败';
  }
}

function renderShop(wallet, rechargeProducts, itemProducts, inventory) {
  const body = $('#shop-body');
  if (!body) return;
  const balance = Number(wallet.diamonds || 0);
  const owned = new Map(inventory.map((item) => [item.productId, Number(item.quantity || 0)]));

  const rechargeCards = rechargeProducts.map((p) => {
    const total = diamondTotal(p);
    const bonus = Number(p.bonusDiamonds || 0);
    const price = (Number(p.priceFen || 0) / 100).toFixed(2).replace(/\.00$/, '');
    return `<div class="shop-item">
      <div class="shop-name">${esc(p.name || p.productId)}</div>
      <div class="shop-diamonds">${total} 钻石</div>
      ${bonus > 0 ? `<div class="shop-bonus">含赠送 ${bonus}</div>` : ''}
      <div class="shop-price">¥${price}</div>
      <button class="btn primary wide" data-buy="${esc(p.productId)}">充值</button>
    </div>`;
  }).join('');

  const itemCards = itemProducts.map((p) => {
    const price = Number(p.diamonds || 0);
    const ownedCount = owned.get(p.productId) || 0;
    const short = balance < price;
    return `<div class="shop-item">
      <div class="shop-name">${esc(p.name || p.productId)}</div>
      <div class="shop-desc">${esc(p.description || '')}</div>
      <div class="shop-diamonds">${price} 钻石</div>
      <div class="muted">已拥有 ${ownedCount}</div>
      <button class="btn ${short ? '' : 'primary'} wide" data-item="${esc(p.productId)}"
        data-name="${esc(p.name || p.productId)}" data-price="${price}" ${short ? 'disabled' : ''}>
        ${short ? '钻石不足' : '购买'}
      </button>
    </div>`;
  }).join('');

  const inventoryRows = inventory.map((item) => `<div class="inventory-row">
      <span>${esc(item.name || item.productId)}</span>
      <b>×${Number(item.quantity || 0)}</b>
    </div>`).join('');

  const panel = shopTab === 'recharge'
    ? `<div class="shop-grid">${rechargeCards || '<p class="muted">暂无充值档位</p>'}</div>
       <p class="hint">网页端仅用于本地联调；正式充值请在微信小程序内完成。</p>`
    : `<div class="shop-grid">${itemCards || '<p class="muted">暂无道具商品</p>'}</div>
       <h3 class="shop-section-title">我的道具</h3>
       <div class="shop-inventory">${inventoryRows || '<p class="muted">暂无道具，购买后会出现在这里。</p>'}</div>`;

  body.innerHTML = `
    <div class="shop-wallet">
      <div><span class="shop-balance">${balance}</span><span class="muted"> 钻石</span></div>
      <div class="muted">累计充值 ${Number(wallet.totalRecharged || 0)}</div>
    </div>
    <div class="shop-tabs">
      <button class="shop-tab ${shopTab === 'recharge' ? 'active' : ''}" data-tab="recharge">充值钻石</button>
      <button class="shop-tab ${shopTab === 'item' ? 'active' : ''}" data-tab="item">道具商店</button>
    </div>
    ${panel}`;

  $$('#modal-root [data-tab]').forEach((node) => {
    node.addEventListener('click', () => {
      shopTab = node.dataset.tab;
      renderShop(wallet, rechargeProducts, itemProducts, inventory);
    });
  });
  $$('#modal-root [data-buy]').forEach((node) => {
    node.addEventListener('click', () => buyRecharge(node.dataset.buy, node));
  });
  $$('#modal-root [data-item]').forEach((node) => {
    node.addEventListener('click', () => buyItem(node.dataset.item, node.dataset.name, Number(node.dataset.price)));
  });
}

function buyItem(productId, name, price) {
  showConfirm(`花费 ${price} 钻石购买「${name}」？`, async () => {
    try {
      const res = await rpc('shop_item_purchase', 'PurchaseItemRequest', 'PurchaseItemResponse', {
        productId, quantity: 1,
      });
      toast(`购买成功：${res.productName} ×${Number(res.quantity || 1)}，余额 ${Number(res.balanceAfter || 0)} 钻石`);
      await refreshShopBalance();
      await showShopModal('item');
    } catch (err) {
      toast(err.message || '购买失败', true);
    }
  });
}

async function buyRecharge(productId, button) {
  setLoading(button, true, '下单中…');
  try {
    const res = await rpc('shop_recharge_create', 'CreateRechargeOrderRequest', 'CreateRechargeOrderResponse', { productId });
    if (res.mock || res.status === 'paid') {
      toast(`充值成功，到账 ${Number(res.diamonds || 0) + Number(res.bonusDiamonds || 0)} 钻石`);
      await refreshShopBalance();
      await showShopModal();
      return;
    }
    openModal(`<div class="modal-mask"><div class="modal">
      <h2>等待支付</h2>
      <div class="modal-sub">订单 ${esc(res.orderId)}，金额 ¥${(Number(res.amountFen || 0) / 100).toFixed(2)}</div>
      <p class="hint">网页端无法调起微信支付，请在微信小程序内登录同一账号完成支付。</p>
      <div class="modal-actions">
        <button class="btn ghost" data-close>关闭</button>
        <button class="btn primary" data-check>我已支付，刷新</button>
      </div>
    </div></div>`);
    const check = $('#modal-root [data-check]');
    if (check) {
      check.addEventListener('click', async () => {
        const paid = await pollRecharge(res.orderId);
        if (paid) {
          toast('充值已到账');
          await refreshShopBalance();
          await showShopModal();
        } else {
          toast('尚未到账，请稍后再试');
        }
      });
    }
  } catch (err) {
    toast(err.message || '充值失败', true);
  } finally {
    setLoading(button, false);
  }
}

async function pollRecharge(orderId) {
  for (let i = 0; i < 5; i++) {
    try {
      const res = await rpc('shop_recharge_get', 'GetRechargeOrderRequest', 'GetRechargeOrderResponse', { orderId });
      if (res.order && res.order.status === 'paid') return true;
    } catch (_) { /* 轮询期间忽略单次失败 */ }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  return false;
}

/* ============================== 历史 ============================== */

async function showHistoryModal() {
  S.history = { cursor: '', items: [], loading: false };
  openModal(`<div class="modal-mask"><div class="modal wide">
    <h2>牌局历史</h2>
    <div class="modal-sub">仅显示你参与过的局，点击查看完整行牌记录；仅可查询最近 30 天</div>
    <div class="filter-row">
      <label class="field">开始日期<input type="date" id="history-start"></label>
      <label class="field">结束日期<input type="date" id="history-end"></label>
      <label class="field">所属比赛<select id="history-competition"><option value="">全部比赛</option></select></label>
    </div>
    <div id="history-list"><div class="muted">加载中…</div></div>
    <div class="modal-actions">
      <button class="btn" id="history-more" disabled>加载更多</button>
      <button class="btn ghost" data-close>关闭</button>
    </div>
  </div></div>`);
  fillCompetitionSelect($('#history-competition'), '全部比赛');
  const resetAndLoad = () => {
    S.history = { cursor: '', items: [], loading: false };
    loadHistoryPage(false);
  };
  ['#history-start', '#history-end', '#history-competition'].forEach((sel) => {
    const node = $(sel);
    if (node) node.addEventListener('change', resetAndLoad);
  });
  $('#history-more').addEventListener('click', () => loadHistoryPage(true));
  await loadHistoryPage(false);
}

async function loadHistoryPage(append) {
  if (S.history.loading) return;
  const startMs = dateInputToMs($('#history-start')?.value, false);
  const endMs = dateInputToMs($('#history-end')?.value, true);
  if (startMs && endMs && startMs >= endMs) {
    toast('开始时间需早于结束时间', true);
    return;
  }
  S.history.loading = true;
  const moreBtn = $('#history-more');
  if (moreBtn) moreBtn.disabled = true;
  try {
    const res = await rpc('game_history_list', 'GameHistoryListRequest', 'GameHistoryListResponse', {
      limit: 20,
      cursor: S.history.cursor || '',
      startMs,
      endMs,
      competitionId: $('#history-competition')?.value || '',
    });
    if (append) S.history.items.push(...(res.rounds || []));
    else S.history.items = res.rounds || [];
    S.history.cursor = res.nextCursor || '';
    renderHistoryList();
  } catch (err) {
    toast(err.message, true);
  } finally {
    S.history.loading = false;
    if (moreBtn) moreBtn.disabled = !S.history.cursor;
  }
}

function renderHistoryList() {
  const box = $('#history-list');
  if (!box) return;
  if (!S.history.items.length) { box.innerHTML = '<div class="muted">暂无历史</div>'; return; }
  box.innerHTML = S.history.items.map((r) => {
    const comp = r.competitionId ? ` · 比赛 ${esc(r.competitionId)}` : '';
    return `<div class="history-item" data-round-id="${esc(r.roundId)}">
    <div class="history-head">
      <span>房间 ${esc(r.roomId)} · 第 ${r.round}/${r.rounds} 局 ${r.finalRound ? '· 本场结束' : ''}${comp}</span>
      <span class="${deltaClass(r.myDelta)}">${fmtDelta(r.myDelta)}</span>
    </div>
    <div class="history-sub">
      <span>${r.reason === 'draw' ? '黄庄' : (r.reason === 'aborted' ? '未完成' : '胡牌')}</span>
      <span>累计 ${fmtDelta(r.myMatchTotal)}</span>
      <span>${fmtTime(r.finishedAt)}</span>
    </div>
  </div>`;
  }).join('');
  box.querySelectorAll('[data-round-id]').forEach((node) => {
    node.addEventListener('click', () => showHistoryDetail(node.dataset.roundId));
  });
}

async function showHistoryDetail(roundId) {
  const box = $('#history-list');
  if (box) box.innerHTML = '<div class="muted">加载详情…</div>';
  try {
    const res = await rpc('game_history_get', 'GameHistoryGetRequest', 'GameHistoryGetResponse', { roundId });
    const s = res.summary || {};
    const players = (res.players || []).map((p) => `<tr>
      <td>${Number(p.seat) + 1}</td><td>${esc(p.nickname || '玩家')}</td>
      <td class="${deltaClass(p.delta)}">${fmtDelta(p.delta)}</td>
      <td class="${deltaClass(p.matchTotal)}">${fmtDelta(p.matchTotal)}</td></tr>`).join('');
    const actions = (res.actions || []).map((a) => {
      const isCompare = a.type === 'chi' && a.detail === '比牌';
      return `<div class="action-line">
      <span class="action-seq">${a.seq}</span>
      <span class="action-type">${isCompare ? '比' : (ACTION_LABEL[a.type] || a.type)}</span>
      <span>${a.seat != null ? esc(playerName(a.seat)) : ''}${a.sourceSeat != null && Number(a.sourceSeat) >= 0 ? ' ← ' + esc(playerName(a.sourceSeat)) : ''}</span>
      ${(a.cards || []).map((c) => cardEl(c, { static: true })).join('')}
      ${a.detail && !isCompare ? `<span class="muted">${esc(a.detail)}</span>` : ''}
    </div>`;
    }).join('');
    const compText = s.competitionId ? ` · 比赛 ${esc(s.competitionId)}` : '';
    const html = `<div class="modal-mask"><div class="modal wide">
      <h2>牌局详情</h2>
      <div class="modal-sub">房间 ${esc(s.roomId || '')} · 第 ${s.round ?? 0}/${s.rounds ?? 0} 局 · ${s.reason === 'draw' ? '黄庄' : (s.reason === 'aborted' ? '未完成' : '胡牌')} · ${fmtTime(s.finishedAt)}${compText}</div>
      <div class="result-score">
        <span class="score-pill">庄家 <b>${Number(res.dealerSeat) + 1}</b> 号位</span>
        <span class="score-pill">胡数 <b>${res.huShu ?? 0}</b></span>
        ${res.special ? `<span class="score-pill">特殊 <b>${esc(res.special)}</b></span>` : ''}
        ${res.baoType ? `<span class="score-pill">包赔 <b>${esc(res.baoType)}</b></span>` : ''}
      </div>
      <table class="table-simple">
        <thead><tr><th>座位</th><th>玩家</th><th>本局</th><th>场累计</th></tr></thead>
        <tbody>${players || '<tr><td colspan="4" class="muted">无</td></tr>'}</tbody>
      </table>
      <h3 style="margin:16px 0 4px">行牌记录（${(res.actions || []).length} 条）</h3>
      <div class="actions-log">${actions || '<div class="muted">无</div>'}</div>
      <div class="modal-actions">
        <button class="btn" data-back>返回列表</button>
        <button class="btn ghost" data-close>关闭</button>
      </div>
    </div></div>`;
    openModal(html);
    $('#modal-root [data-back]').addEventListener('click', () => showHistoryModal());
  } catch (err) {
    toast(err.message, true);
    if (box) box.innerHTML = '<div class="muted">加载失败</div>';
  }
}

/* ============================== 初始化 ============================== */

function setLoading(button, loading, text) {
  if (!button) return;
  if (loading) {
    button.dataset.original = button.textContent;
    button.textContent = text || '处理中…';
    button.disabled = true;
  } else {
    button.textContent = button.dataset.original || button.textContent;
    button.disabled = false;
  }
}

function bindEvents() {
  $('#btn-login').addEventListener('click', () => {
    $('#login-error').textContent = '';
    doLogin().catch((err) => { $('#login-error').textContent = err.message; });
  });
  $('#login-nickname').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-login').click(); });
  $('#btn-new-account').addEventListener('click', () => {
    setStored('deviceId', null);
    setStored('nickname', null);
    setStored('auto', null);
    setStored('matchId', null);
    setStored('roomId', null);
    $('#login-nickname').value = '玩家' + Math.floor(1000 + Math.random() * 9000);
    toast('已生成新的测试账号，点击进入游戏');
  });
  $('#btn-logout').addEventListener('click', logout);
  $('#btn-create').addEventListener('click', createRoom);
  $('#btn-join').addEventListener('click', joinRoom);
  $('#join-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join').click(); });
  $('#btn-rejoin').addEventListener('click', () => {
    if (!stored('roomId')) return toast('没有可返回的房间', true);
    resumeRoom().then((ok) => { if (!ok) renderRecentRoom(); });
  });
  $('#btn-lobby-history').addEventListener('click', showHistoryModal);
  $('#btn-lobby-history-2').addEventListener('click', showHistoryModal);
  $('#btn-lobby-shop').addEventListener('click', () => showShopModal());
  $('#btn-room-history').addEventListener('click', showHistoryModal);
  $('#btn-competition-create').addEventListener('click', showCreateCompetitionModal);
  $('#btn-competition-join').addEventListener('click', showJoinCompetitionModal);
  $('#btn-dissolve').addEventListener('click', dissolveRoom);
  $('#btn-leave').addEventListener('click', leaveRoom);
  $('#btn-ready').addEventListener('click', toggleReady);
  $('#btn-location-confirm').addEventListener('click', confirmLocation);
  $('#btn-auto').addEventListener('click', toggleAuto);
  $('#btn-voice').addEventListener('click', showVoiceModal);
  window.addEventListener('beforeunload', () => { S.intentionalClose = true; });
  setInterval(updateDeadlines, 500);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

async function init() {
  try {
    await loadProtos();
  } catch (err) {
    $('#login-error').textContent = '加载 proto 失败：' + err.message + '（请通过 http 服务访问本页面）';
    return;
  }
  bindEvents();
  buildSpecialPlays();

  const savedServer = stored('server');
  const savedKey = stored('key');
  const savedNick = stored('nickname');
  const savedDevice = stored('deviceId');
  if (savedServer) $('#login-server').value = savedServer;
  if (savedKey) $('#login-key').value = savedKey;
  if (savedNick) $('#login-nickname').value = savedNick;
  if (!savedDevice) {
    $('#login-nickname').value = '玩家' + Math.floor(1000 + Math.random() * 9000);
  } else if (savedNick && stored('auto') === '1') {
    doLogin().catch((err) => { $('#login-error').textContent = err.message; });
  }
}

init();
