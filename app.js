'use strict';

/* ============================== 常量 ============================== */

const TYPE_NAMES = [
  'Control', 'Hello', 'Welcome', 'Heartbeat', 'Ack', 'Resume', 'GoAway', 'WireError',
  'RoomCmd', 'LeaveRoomRequest', 'ResyncRequest', 'RoomEvent', 'RoomClosed', 'GameCmd',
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
  'MatchRoomRequest', 'ChangeTableRequest', 'SetTrusteeRequest', 'VoteKickRequest',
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

const RANKS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const RANKS_UPPER = ['', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖', '拾'];
// 特殊玩法按地区区分：泸州与兴文可选项目不同，服务端会再次校验。
const SPECIAL_PLAYS_LUZHOU = [
  [3, '三拢四坎'], [4, '归'], [5, '三招胡'], [6, '圈'], [7, '空中飞'],
  [18, '水上漂'], [8, '黑摆'], [10, '红堂底'], [12, '二维码'],
];
const SPECIAL_PLAYS_XINGWEN = [
  [4, '归'], [17, '无限归'], [6, '圈'], [7, '空中飞／水上漂／海底捞／海底炮'],
  [10, '红堂底'], [12, '二维码'], [16, '查叫'],
];
// 标准建房面板隐藏的旧玩法仍保留名称，用于兼容旧房间的规则摘要。
const SPECIAL_PLAY_LABELS = {
  3: '三拢四坎', 4: '归', 5: '三招胡', 6: '圈', 8: '黑摆', 9: '昆四番',
  10: '红底', 11: '堂底归', 12: '二维码', 13: '血战', 15: '整胡翻倍',
  16: '查叫', 17: '无限归', 18: '水上漂',
};
const STATUS_LABEL = { waiting: '等待准备', playing: '行牌中', between_rounds: '局间准备', dissolved: '已解散' };
const PHASE_LABEL = { declaring: '开局声明', dealer_bao: '首舍补爆', playing: '行牌', claiming: '响应中', finished: '本局结束' };
const MELD_LABEL = { 1: '碰', 2: '砍', 3: '招', 4: '垅', 5: '吃' };
const ACTION_LABEL = {
  start: '开局', draw: '摸牌', discard: '打牌', keep: '过牌', quad: '招/垅',
  peng: '碰', zhao: '招', chi: '吃', pass: '过', hu: '胡牌', draw_result: '黄庄', bao: '爆牌',
};
const QIA_LUAN_LABEL = { 1: '默认', 2: '恰五乱六', 3: '恰八乱八', 4: '恰八乱十' };
const PATTERN_LABEL = {
  self_draw: '自摸', qia_hu: '恰胡', luan_hu: '乱胡', red_hu: '红胡', black_hu: '黑胡',
  gui: '归', unlimited_gui: '无限归', circle: '圈', air_fly: '空中飞', black_opening: '黑摆',
  three_long_four_kan: '三拢四坎', three_zhao: '三招胡', kun_hu: '昆胡',
  red_bottom: '红底', hall_bottom_gui: '堂底归', qr_code: '二维码',
  whole_hu_double: '整胡翻倍', bao_pai_1: '爆牌×1', bao_pai_2: '爆牌×2', bao_pai_3: '爆牌×3',
  tian_hu: '天胡', di_hu: '地胡',
  water_drift: '水上漂', sea_bottom: '海底捞', sea_bottom_pao: '海底炮',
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

// 后端地址默认跟随页面主机：本机访问用 127.0.0.1，局域网其他设备访问时自动指向同一台机器。
const PAGE_HOST = (typeof location !== 'undefined' && location.hostname) || '127.0.0.1';

const S = {
  apiBase: `http://${PAGE_HOST}:18080`,
  wsBase: `ws://${PAGE_HOST}:18081`,
  session: null,
  socket: null,
  socketReady: false,
  socketPending: false,
  socketGen: 0,
  replaced: false,
  roomHintOffered: false,
  intentionalClose: false,
  reconnectTimer: null,
  reconnectAttempts: 0,
  refreshTimer: null,
  cid: 0,
  sseq: 0,
  epoch: 0,
  lastSeq: 0,
  resumeToken: '',
  sessionId: '',
  helloReady: false,
  pendingIntent: null,
  // invite 记录当前邀请链接带来的房号与邀请人，成功发起进房后清空。
  invite: null,
  ackTimer: null,
  heartbeatTimer: null,
  lastServerMs: 0,
  roomId: null,
  room: null,
  game: null,
  lastResult: null,
  lastSession: null,
  pendingSession: null,
  selectedCard: null,
  auto: false,
  // trusteeMode: '' | 'smart' | 'normal'，由服务端托管；auto 仅用于自动准备与结算弹窗。
  trusteeMode: '',
  autoKey: '',
  // autoReadyAt 是下一次允许自动准备的时间戳，用于限流与失败重试。
  autoReadyAt: 0,
  logs: [],
  history: { cursor: '', items: [], loading: false, error: '', filters: { start: '', end: '', competitionId: '' } },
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
const PROTO_VER = '35';
// 与服务端 api.JoinSource 对齐：进房来源随 JoinRoomRequest 上报。
const JOIN_SOURCE_ROOM_ID = 1;
const JOIN_SOURCE_INVITE_LINK = 2;

/* ============================== 工具 ============================== */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// avatarHtml 渲染圆形头像；无头像或加载失败时显示昵称首字。
function avatarHtml(url, name, className = 'player-avatar') {
  const label = String(name || '').trim() || '玩家';
  const initial = esc(label.slice(0, 1));
  // 允许 https、内联图片与站内相对路径（机器人头像使用内联 SVG，避免依赖静态资源）。
  const safeURL = typeof url === 'string' && /^(https?:\/\/|data:image\/|\/[^/])/i.test(url) ? esc(url) : '';
  const img = safeURL
    ? `<img src="${safeURL}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`
    : '';
  return `<div class="${className}">${img}<span>${initial}</span></div>`;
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
  return type.encode(type.fromObject(value)).finish();
}
function decode(name, bytes) {
  const type = T[name];
  return type.toObject(type.decode(bytes), { longs: String, defaults: true, oneofs: true });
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
// setConnStatus 更新大厅顶部的实时连接状态指示。
function setConnStatus(text, state) {
  const node = $('#conn-status');
  if (!node) return;
  node.textContent = text;
  node.dataset.state = state || '';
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
    if (data && data.error && typeof data.error === 'object') return String(data.error.message || data.error.code || text);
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
  await protoRoot.load(['common.proto', 'auth.proto', 'room.proto', 'game.proto', 'history.proto', 'competition.proto', 'shop.proto', 'wire.proto']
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

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = Number(status) || 0;
    this.retryAfter = 0;
  }
}

function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)); }

let forcingRelogin = false;

// forceRelogin 在凭证失效时统一清理本地会话并回到登录页，避免页面停留在按钮不可操作的状态。
function forceRelogin(reason) {
  if (forcingRelogin) return;
  forcingRelogin = true;
  setTimeout(() => { forcingRelogin = false; }, 1000);

  closeSocket();
  if (S.refreshTimer) clearInterval(S.refreshTimer);
  S.refreshTimer = null;
  S.session = null;
  S.pendingIntent = null;
  S.room = null;
  S.game = null;
  S.lastResult = null;
  S.roomId = null;
  S.epoch = 0;
  S.lastSeq = 0;
  S.resumeToken = '';
  S.reconnectAttempts = 0;
  S.auto = false;
  S.trusteeMode = '';
  S.replaced = false;
  setConnStatus('实时连接：未登录', '');
  ['auto', 'roomId', 'resumeToken', 'epoch', 'lastSeq'].forEach((key) => setStored(key, null));
  setLoading($('#btn-login'), false);
  showView('login');
  $('#lobby-nickname').textContent = '未登录';
  const message = reason || '登录已过期，请重新登录';
  $('#login-error').textContent = message;
  toast(message, true);
}

// apiFetch 统一处理 401：凭证失效时清理会话并回到登录页，其余状态码交给调用方解析。
// 所有请求默认 10 秒超时，避免后端挂起时界面永久停留在加载状态。
async function apiFetch(url, options = {}) {
  const controller = new AbortController();
  const timeoutMs = Number(options.timeoutMs || 0) || 10000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { ...options, timeoutMs: undefined, signal: controller.signal });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new ApiError('请求超时，请稍后重试', 0);
    throw new ApiError('网络请求失败，请检查网络连接', 0);
  } finally {
    clearTimeout(timer);
  }
  if (res.status === 401) {
    const text = await res.text();
    forceRelogin('登录已过期，请重新登录');
    throw new ApiError(parseErrorText(text) || '登录已过期，请重新登录', 401);
  }
  return res;
}

async function deviceLogin(server, deviceId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(`${server}/api/v1/auth/device`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device_id: deviceId }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') throw new ApiError('登录请求超时，请稍后重试', 0);
    throw new ApiError('网络请求失败，请检查网络连接', 0);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  if (res.status === 429) {
    const err = new ApiError('登录过于频繁，请稍后重试', 429);
    err.retryAfter = Number(res.headers.get('Retry-After')) || 0;
    throw err;
  }
  if (!res.ok) throw new ApiError(parseErrorText(text), res.status);
  return JSON.parse(text);
}

async function rpc(name, requestType, responseType, payload = {}) {
  if (!S.session) throw new Error('未登录');
  const body = encode(requestType, payload);
  const res = await apiFetch(`${S.apiBase}/api/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${S.session.accessToken}`,
      'Content-Type': 'application/x-protobuf',
    },
    body,
  });
  if (!res.ok) throw new ApiError(parseErrorText(await res.text()), res.status);
  return decode(responseType, new Uint8Array(await res.arrayBuffer()));
}

async function refreshSession() {
  if (!S.session || !S.session.refreshToken) return;
  const res = await apiFetch(`${S.apiBase}/api/v1/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: S.session.refreshToken }),
  });
  const text = await res.text();
  if (!res.ok) throw new ApiError(parseErrorText(text), res.status);
  const auth = JSON.parse(text);
  S.session.accessToken = auth.access_token;
  S.session.refreshToken = auth.refresh_token;
  S.session.userId = auth.user_id;
  S.session.sessionId = auth.session_id;
}

async function fetchWSTicket() {
  const res = await apiFetch(`${S.apiBase}/api/v1/ws-ticket`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${S.session.accessToken}` },
  });
  const text = await res.text();
  if (!res.ok) throw new ApiError(parseErrorText(text), res.status);
  return JSON.parse(text).ticket;
}

// loginWithBackoff 对 429 做指数退避，避免批量登录时直接失败。
async function loginWithBackoff(server, deviceId) {
  const maxRetries = 4;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await deviceLogin(server, deviceId);
    } catch (err) {
      if (err.status !== 429 || attempt >= maxRetries) {
        if (err.status === 429) throw new ApiError('登录过于频繁，请稍后重试', 429);
        throw err;
      }
      const waitMs = err.retryAfter > 0
        ? err.retryAfter * 1000
        : Math.min(8000, 500 * Math.pow(2, attempt));
      const delay = Math.round(waitMs * (0.85 + Math.random() * 0.3));
      $('#login-error').textContent = `登录过于频繁，${Math.ceil(delay / 1000)} 秒后自动重试…`;
      await sleep(delay);
    }
  }
}

async function doLogin() {
  const server = $('#login-server').value.trim().replace(/\/+$/, '');
  let wsServer = $('#login-ws-server').value.trim().replace(/\/+$/, '');
  const enteredNickname = $('#login-nickname').value.trim();
  if (!server) throw new Error('请填写服务器地址');
  if (!/^https?:\/\//.test(server)) throw new Error('服务器地址需以 http:// 或 https:// 开头');
  if (!wsServer) wsServer = server.replace(/^http/, 'ws');
  if (!/^wss?:\/\//.test(wsServer)) throw new Error('网关地址需以 ws:// 或 wss:// 开头');

  let deviceId = stored('deviceId');
  if (!deviceId) { deviceId = genDeviceId(); setStored('deviceId', deviceId); }

  setLoading($('#btn-login'), true, '登录中…');
  try {
    const auth = await loginWithBackoff(server, deviceId);
    S.apiBase = server;
    S.wsBase = wsServer;
    S.session = {
      userId: auth.user_id || '',
      accessToken: auth.access_token,
      refreshToken: auth.refresh_token,
      sessionId: auth.session_id || '',
      expiresIn: Number(auth.expires_in || 900),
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
    setStored('wsBase', wsServer);
    setStored('auto', '1');
    S.replaced = false;

    startTokenRefresh();
    await enterLobby();
  } finally {
    setLoading($('#btn-login'), false);
  }
}

function startTokenRefresh() {
  if (S.refreshTimer) clearInterval(S.refreshTimer);
  const ttl = Number(S.session?.expiresIn || 900);
  const every = Math.max(60, Math.floor(ttl * 0.6)) * 1000;
  S.refreshTimer = setInterval(async () => {
    try {
      await refreshSession();
    } catch (err) {
      // 401 已由 forceRelogin 处理；网络类错误下个周期继续尝试。
      if (err.status !== 401) console.warn('刷新 token 失败', err);
    }
  }, every);
}

function logout() {
  if (S.socket && S.socket.readyState === WebSocket.OPEN) {
    try { closeSocket(); } catch (_) {}
  }
  if (S.refreshTimer) clearInterval(S.refreshTimer);
  S.refreshTimer = null;
  S.session = null;
  S.room = null;
  S.game = null;
  S.roomId = null;
  S.epoch = 0;
  S.lastSeq = 0;
  S.resumeToken = '';
  S.reconnectAttempts = 0;
  S.competitions = [];
  S.competitionId = '';
  S.replaced = false;
  setConnStatus('实时连接：未登录', '');
  ['auto', 'roomId', 'resumeToken', 'nickname', 'epoch', 'lastSeq'].forEach((k) => setStored(k, null));
  showView('lobby');
  showView('login');
  $('#lobby-nickname').textContent = '未登录';
}

/* ============================== 大厅 ============================== */

async function enterLobby() {
  S.apiBase = stored('server') || S.apiBase;
  S.wsBase = stored('wsBase') || S.wsBase;
  showView('lobby');
  clearPendingButtons();
  $('#lobby-nickname').textContent = S.session.nickname;
  $('#lobby-userid').textContent = S.session.userId;
  $('#lobby-avatar').textContent = (S.session.nickname || '我').slice(0, 1);

  buildSpecialPlays(Number($('#create-region').value) || 1);
  syncRulesForm(false);
  syncPlayerCountForm();
  renderRecentRoom();
  loadLobbyStats();
  loadCompetitions();
  refreshShopBalance();

  // 登录且资料完善后立即建立常驻连接，大厅与房间共用。
  ensureSocket();
  // 位置相近校验需要坐标：登录后尽力获取并缓存，失败或拒绝授权则不上报。
  requestGeoLocation();

  const savedRoom = stored('roomId');
  if (savedRoom) {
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

function fillSelect(select, values, labels) {
  const current = Number(select.value);
  select.innerHTML = values.map((value, idx) =>
    `<option value="${value}">${labels ? labels[idx] : value}</option>`
  ).join('');
  select.value = values.includes(current) ? String(current) : String(values[0]);
}

// updateBottomRevealField 控制“底牌翻开”选项：勾选红堂底时显示。
function updateBottomRevealField() {
  const field = $('#field-bottom-reveal');
  if (!field) return;
  const reveal = $('#create-bottom-reveal');
  const show = $$('#special-plays input[data-special]').some((x) =>
    x.checked && (Number(x.dataset.special) === 10 || Number(x.dataset.special) === 11));
  field.style.display = show ? '' : 'none';
  if (!show) reveal.value = '1';
}

// syncSpecialPlayDependencies 维护“无限归”对“归”的主从关系。
function syncSpecialPlayDependencies() {
  const box = $('#special-plays');
  const gui = box?.querySelector('input[data-special="4"]');
  const infinity = box?.querySelector('input[data-special="17"]');
  if (!infinity) return;
  const enabled = !!gui?.checked;
  infinity.disabled = !enabled;
  infinity.closest('label')?.classList.toggle('disabled', !enabled);
  if (!enabled) infinity.checked = false;
}

// buildSpecialPlays 按地区重建特殊玩法勾选项；切换地区时默认全部不勾。
function buildSpecialPlays(region, reset) {
  const box = $('#special-plays');
  if (!box) return;
  if (box.dataset.bound !== '1') {
    box.dataset.bound = '1';
    box.addEventListener('change', () => {
      syncSpecialPlayDependencies();
      updateBottomRevealField();
    });
  }
  if (box.dataset.built === String(region)) {
    if (reset) $$('#special-plays input[data-special]').forEach((x) => { x.checked = false; });
    syncSpecialPlayDependencies();
    updateBottomRevealField();
    return;
  }
  box.dataset.built = String(region);
  const plays = Number(region) === 2 ? SPECIAL_PLAYS_XINGWEN : SPECIAL_PLAYS_LUZHOU;
  box.innerHTML = plays.map(([value, label]) =>
    `<label class="switch${value === 17 ? ' special-child' : ''}"><input type="checkbox" data-special="${value}"><span>${value === 17 ? '└ ' : ''}${label}</span></label>`
  ).join('');
  const fixed = $('#fixed-rules');
  if (fixed) {
    fixed.textContent = Number(region) === 2
      ? '天胡、地胡、爆牌、黑胡、红胡、昆胡、梗、无胡'
      : '查叫（仅自动判下叫）、天胡、地胡、爆牌、黑胡、红胡、昆胡、梗、无胡、海底捞、海底炮';
  }
  syncSpecialPlayDependencies();
  updateBottomRevealField();
}

// syncRulesForm 让建房规则表单随地区与底分模式联动；reset 为 true 时回到该地区最小档默认值。
function syncRulesForm(reset) {
  const region = $('#create-region');
  const mode = $('#create-base-mode');
  const score = $('#create-base-score');
  const cap = $('#create-cap');
  const hint = $('#base-score-hint');
  if (!region || !mode || !score || !cap) return;
  if (region.dataset.bound !== '1') {
    region.dataset.bound = '1';
    region.addEventListener('change', () => syncRulesForm(true));
    mode.addEventListener('change', () => syncRulesForm(true));
    score.addEventListener('change', () => {
      if (Number(region.value) !== 2) return;
      const idx = [2, 5, 10].indexOf(Number(score.value));
      cap.value = String([80, 140, 400][idx] || 80);
    });
  }
  const isXingwen = Number(region.value) === 2;
  const modeField = $('#field-base-mode');
  const qiaField = $('#field-qia-luan');
  if (modeField) modeField.style.display = isXingwen ? 'none' : '';
  if (qiaField) qiaField.style.display = isXingwen ? 'none' : '';

  if (isXingwen) {
    mode.value = '2';
    score.style.display = '';
    score.disabled = false;
    if (hint) hint.style.display = 'none';
    fillSelect(score, [2, 5, 10], ['2/3/4', '5/6/7', '10/15/20']);
    fillSelect(cap, [80, 140, 400]);
    if (reset) {
      score.value = '2';
      cap.value = '80';
      $('#create-qia-luan').value = '1';
    }
    const idx = [2, 5, 10].indexOf(Number(score.value));
    cap.value = String([80, 140, 400][idx] || 80);
    cap.disabled = true;
  } else {
    // 泸州底分阶梯由底分模式固定：不加底 10 段起 2、加底 10 段起 3，之后每 10 胡 +1。
    const add = Number(mode.value) === 1;
    const start = add ? 3 : 2;
    const caps = add ? [48, 96, 128, 256] : [32, 64, 96, 128];
    fillSelect(score, [start]);
    score.value = String(start);
    score.disabled = true;
    score.style.display = 'none';
    if (hint) {
      hint.style.display = '';
      hint.textContent = `10段${start} / 20段${start + 1} / 30段${start + 2}…`;
    }
    fillSelect(cap, caps);
    if (reset) {
      cap.value = String(caps[0]);
      $('#create-qia-luan').value = '1';
    }
    cap.disabled = false;
  }
  buildSpecialPlays(Number(region.value) || 1, !!reset);
}

// syncPlayerCountForm 同步建房人数与训练房文案：机器人数量按房间人数补满座位。
function syncPlayerCountForm() {
  const select = $('#create-max-players');
  const label = $('#create-training-label');
  if (!select) return;
  if (select.dataset.bound !== '1') {
    select.dataset.bound = '1';
    select.addEventListener('change', syncPlayerCountForm);
  }
  if (label) {
    const bots = Math.max(1, (Number(select.value) || 3) - 1);
    label.textContent = `训练房（1 真人 + ${bots} 机器人）`;
  }
}

// requestGeoLocation 在登录后尽量获取一次定位并缓存；浏览器拒绝授权或超时时静默跳过。
function requestGeoLocation() {
  if (!navigator.geolocation) return;
  if (S.location && Date.now() - S.locationAt < 5 * 60 * 1000) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      S.location = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      S.locationAt = Date.now();
    },
    () => {},
    { enableHighAccuracy: false, timeout: 4000, maximumAge: 300000 },
  );
}

// geoCoords 返回可上报的坐标字段；未取得定位时返回空对象，服务端视为未提供。
function geoCoords() {
  const loc = S.location;
  if (!loc || !Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return {};
  return { lat: loc.lat, lng: loc.lng };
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
  const region = Number($('#create-region').value) || 1;
  const baseMode = region === 2 ? 2 : Number($('#create-base-mode').value);
  const specialPlays = $$('#special-plays input[data-special]').filter((x) => x.checked).map((x) => Number(x.dataset.special));
  // 红堂底是一个 UI 选项，同时启用红底与堂底归；无限归始终携带普通归。
  if (specialPlays.includes(10) && !specialPlays.includes(11)) specialPlays.push(11);
  if (specialPlays.includes(17) && !specialPlays.includes(4)) specialPlays.push(4);
  const hasBottom = specialPlays.includes(10) || specialPlays.includes(11);
  return {
    region,
    maxPlayers: Number($('#create-max-players').value) || 3,
    baseMode,
    // 泸州底分阶梯起始值由模式固定（不加底 2、加底 3），不读取下拉框。
    baseScore: region === 2 ? Number($('#create-base-score').value) : (baseMode === 1 ? 3 : 2),
    scoreCap: Number($('#create-cap').value),
    qiaLuanMode: region === 2 ? 1 : Number($('#create-qia-luan').value),
    selfDrawDouble: $('#create-self-draw').checked,
    discardPayAll: $('#create-pay-all').checked,
    // 红堂底共用翻开时机：开局翻 1、结束翻 2。
    bottomReveal: hasBottom ? Number($('#create-bottom-reveal').value) : 0,
    specialPlays,
  };
}

// enterRoomShell 先铺一个房间壳，权威数据由服务端 RoomState / RoomSnapshot 覆盖。
function enterRoomShell(info = {}) {
  S.roomId = info.roomId || S.roomId || '';
  S.competitionId = info.competitionId || S.competitionId || '';
  S.room = {
    roomId: S.roomId,
    gameMode: info.gameMode || 'classic',
    maxPlayers: Number(info.maxPlayers || 3),
    status: 'waiting',
    rules: info.rules || {},
    competitionId: S.competitionId,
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
  showView('room');
  renderRoom();
}

// beginIntent 记录本次连接要执行的房间动作，WebSocket 收到 Welcome 后发送。
function beginIntent(intent, opts = {}) {
  S.pendingIntent = intent;
  S.reconnectAttempts = 0;
  enterRoomShell({
    roomId: intent.roomId,
    competitionId: intent.req ? intent.req.competitionId : '',
  });
  if (opts.toast) toast(opts.toast);
  // 常驻连接已就绪时直接复用；否则等待 Welcome 后由 onSocketReady 发送。
  if (S.helloReady && S.socket && S.socket.readyState === WebSocket.OPEN) {
    onSocketReady();
    return;
  }
  ensureSocket();
}

// ensureSocket 确保存在一条常驻连接；已连接或正在连接时不重复建连。
function ensureSocket() {
  if (!S.session || S.replaced) return false;
  if (S.socketPending) return true;
  if (S.socket && (S.socket.readyState === WebSocket.CONNECTING || S.socket.readyState === WebSocket.OPEN)) {
    return true;
  }
  openRoomSocket();
  return true;
}

// resumeRoom 用本地房间号与 resume_token 恢复；失败时由服务端错误清理本地记录。
async function resumeRoom() {
  const roomId = stored('roomId');
  if (!roomId || !S.session) return false;
  S.resumeToken = stored('resumeToken') || '';
  S.epoch = Number(stored('epoch') || 0);
  S.lastSeq = Number(stored('lastSeq') || 0);
  beginIntent({ kind: 'resume', roomId });
  return true;
}

async function createRoom() {
  if (!S.session) return toast('请先登录', true);
  if ($('#btn-create') && $('#btn-create').disabled) return;
  const competitionId = $('#create-competition').value || '';
  markPending('#btn-create');
  beginIntent({
    kind: 'create',
    req: {
      gameMode: 'classic',
      rounds: Number($('#create-rounds').value),
      rules: readRulesForm(),
      competitionId,
      training: !!($('#create-training') && $('#create-training').checked),
      ...geoCoords(),
    },
  }, { toast: '正在创建房间…' });
}

// parseInviteLink 解析 ?room=123456&inviter=昵称 形式的邀请链接，预填房号并记录邀请人。
function parseInviteLink() {
  const params = new URLSearchParams(location.search || '');
  const roomId = (params.get('room') || '').trim();
  if (!/^\d{6}$/.test(roomId)) return;
  const inviter = (params.get('inviter') || '').trim().slice(0, 32);
  S.invite = { roomId, inviter };
  const input = $('#join-code');
  if (input) input.value = roomId;
  toast(inviter ? `${inviter} 邀请你加入房间 ${roomId}` : `邀请你加入房间 ${roomId}`);
}

async function joinRoom() {
  if ($('#btn-join') && $('#btn-join').disabled) return;
  const code = $('#join-code').value.trim();
  if (!/^\d{6}$/.test(code)) return toast('请输入 6 位数字房间号', true);
  const invite = S.invite && S.invite.roomId === code ? S.invite : null;
  markPending('#btn-join');
  beginIntent({
    kind: 'join',
    roomId: code,
    joinSource: invite ? JOIN_SOURCE_INVITE_LINK : JOIN_SOURCE_ROOM_ID,
    inviterNickname: invite ? invite.inviter : '',
    ...geoCoords(),
  }, { toast: `正在加入房间 ${code}…` });
}

// inviteRoom 复制带房号与当前昵称的邀请链接，好友通过链接进房会被标记为邀请加入。
async function inviteRoom() {
  if (!S.roomId) return toast('请先进入房间', true);
  const url = new URL(location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', String(S.roomId));
  const nickname = S.session?.nickname || '';
  if (nickname) url.searchParams.set('inviter', nickname);
  const link = url.toString();
  try {
    await navigator.clipboard.writeText(link);
    toast('邀请链接已复制，发给好友即可进房');
  } catch (err) {
    toast(`邀请链接：${link}`);
  }
}

// matchRoom 进入 3 人匹配池：一场固定 1 局，参数全部由服务端设置。
function matchRoom() {
  if (!S.session) return toast('请先登录', true);
  if ($('#btn-match') && $('#btn-match').disabled) return;
  markPending('#btn-match');
  beginIntent({ kind: 'match' }, { toast: '正在匹配 3 人牌桌…' });
}

// changeTable 场结束后换桌：匹配房会立即按原配置重新匹配。
function changeTable() {
  if (!S.roomId) return;
  if (inSession() || Number(S.room?.currentRound || 0) > 0) {
    toast('本场尚未结束，打完一场后才能换桌', true);
    return;
  }
  sendRoomCmd('changeTable', 'ChangeTableRequest', {});
}

function roomSummaryFromState() {
  const room = S.room;
  if (!room) return null;
  const playing = room.status === 'playing';
  return {
    completedRounds: playing
      ? Math.max(0, Number(room.currentRound || 0) - 1)
      : Number(room.currentRound || 0),
    totalRounds: Number(room.rounds || 0),
    aborted: playing,
    scores: (room.players || []).map((p) => ({
      seat: p.seat,
      userId: p.userId,
      nickname: p.nickname || p.username,
      delta: totalDelta(p.seat),
    })),
  };
}

function sessionSummaryHtml(summary) {
  if (!summary) return '<div class="modal-sub">暂无战绩</div>';
  const completed = Number(summary.completedRounds || 0);
  const total = Number(summary.totalRounds || 0);
  const roundText = summary.aborted
    ? `已完成 ${completed}/${total} 局（当前局未结算）`
    : `已完成 ${completed}/${total} 局`;
  const rows = [...(summary.scores || [])]
    .sort((a, b) => Number(a.seat) - Number(b.seat))
    .map((s) => {
      const delta = Number(s.delta || 0);
      return `<div class="total-row"><span>${esc(s.nickname || s.userId || '玩家')}</span><b class="${deltaClass(delta)}">${fmtDelta(delta)}</b></div>`;
    }).join('') || '<div class="muted">--</div>';
  return `<div class="modal-sub">${esc(roundText)}</div><div class="total-deltas">${rows}</div>`;
}

function openSessionSummaryModal(summary, title, subtitle, okLabel, onOk) {
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>${esc(title)}</h2>
    <div class="modal-sub">${esc(subtitle || '')}</div>
    ${sessionSummaryHtml(summary)}
    <div class="modal-actions">
      ${onOk ? '<button class="btn ghost" data-close>取消</button>' : ''}
      <button class="btn primary" data-summary-ok>${esc(okLabel || '确定')}</button>
    </div></div></div>`);
  $('#modal-root [data-summary-ok]').addEventListener('click', () => {
    closeModal();
    if (onOk) onOk();
  });
}

// sessionResultHtml 场结算榜：按名次排序，展示每人本场净得分。
function sessionResultHtml(result) {
  const ranks = result.ranks || [];
  const rows = [...(result.scores || [])]
    .map((s) => ({ ...s, rank: Number(ranks[Number(s.seat)] || 0) }))
    .sort((a, b) => (a.rank || 99) - (b.rank || 99) || Number(a.seat) - Number(b.seat))
    .map((s) => {
      const delta = Number(s.delta || 0);
      const rank = s.rank ? `第 ${s.rank} 名` : '';
      return `<div class="total-row"><span>${rank ? `<b class="muted">${rank}</b> ` : ''}${esc(s.nickname || s.userId || '玩家')}</span><b class="${deltaClass(delta)}">${fmtDelta(delta)}</b></div>`;
    }).join('') || '<div class="muted">--</div>';
  return `<div class="total-deltas">${rows}</div>`;
}

function openSessionResultModal(result) {
  if (!result) return;
  const completed = Number(result.completedRounds || 0);
  const total = Number(result.totalRounds || 0);
  const subtitle = `已完成 ${completed}/${total} 局${result.aborted ? '（本场中断）' : ''}`;
  const isMatchRoom = !!S.room?.matchmaking;
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>本场结算</h2>
    <div class="modal-sub">${esc(subtitle)}</div>
    ${sessionResultHtml(result)}
    <div class="modal-actions">
      ${isMatchRoom ? `<button class="btn primary" data-ready-next>继续游戏</button>
        <button class="btn" data-change-table>换桌</button>
        <button class="btn ghost" data-leave-room>退出</button>` :
        '<button class="btn primary" data-close>返回准备</button>'}
    </div>
  </div></div>`);
  if (isMatchRoom) {
    const readyBtn = $('#modal-root [data-ready-next]');
    if (readyBtn) {
      readyBtn.addEventListener('click', () => {
        closeModal();
        const self = selfRoomPlayer();
        if (self && !self.ready) sendOp(OP_READY, { ready: true });
      });
    }
    const changeBtn = $('#modal-root [data-change-table]');
    if (changeBtn) {
      changeBtn.addEventListener('click', () => {
        closeModal();
        changeTable();
      });
    }
    const leaveBtn = $('#modal-root [data-leave-room]');
    if (leaveBtn) {
      leaveBtn.addEventListener('click', () => {
        closeModal();
        leaveRoom();
      });
    }
  }
  // 托管时无人点击「返回准备」：短暂展示后自动关闭，让自动准备继续，避免被场结算卡住。
  if (S.auto) {
    const opened = S.modal;
    setTimeout(() => { if (S.modal === opened) closeModal(); }, 6000);
  }
}

// onSessionResult 处理场结算：保留最近一场供回看；正场结算自动弹窗，
// 中断场（aborted）由随后的 RoomClosed 弹窗统一展示，避免重复弹窗。
function onSessionResult(result) {
  if (!result) return;
  S.lastSession = result;
  renderRoom();
  if (result.aborted) return;
  // 最后一局结算弹窗可能刚打开：等玩家关闭后再弹场结算，避免直接被覆盖。
  if (S.modal) {
    S.pendingSession = result;
    return;
  }
  openSessionResultModal(result);
}

function openVoteDissolveConfirm() {  if (!S.room) return;
  const playing = S.room.status === 'playing';
  openSessionSummaryModal(roomSummaryFromState(), '发起解散投票？',
    playing ? '本局进行中，需所有在线玩家同意后才会解散。' : '本场未结束，需所有在线玩家同意后才会解散。',
    '发起投票', () => voteDissolve(true));
}

function voteDissolve(agree) {
  if (!S.roomId) return;
  sendRoomCmd('voteDissolve', 'VoteDissolveRequest', {
    roomId: S.roomId,
    agree: !!agree,
  });
}

// openKickVotePicker 选择踢人目标：不能选自己或房主。
function openKickVotePicker() {
  if (!S.room || S.room.status !== 'waiting') return;
  const targets = (S.room.players || [])
    .filter((p) => p.userId !== S.session?.userId && p.userId !== S.room.ownerId)
    .sort((a, b) => Number(a.seat) - Number(b.seat));
  if (!targets.length) {
    toast('没有可踢出的玩家（房主不能被踢出）', true);
    return;
  }
  const rows = targets.map((p) => `<button class="btn ghost" data-kick-target="${esc(p.userId)}">${esc(p.nickname || p.username || '玩家')}（座位 ${Number(p.seat) + 1}）</button>`).join('');
  openModal(`<div class="modal-mask"><div class="modal">
    <h2>投票踢人</h2>
    <div class="modal-sub">需除目标外所有成员同意；被踢出的玩家在本房间解散前无法再次加入。</div>
    <div class="modal-actions">${rows}</div>
    <div class="modal-actions"><button class="btn ghost" data-close>取消</button></div>
  </div></div>`);
  $$('#modal-root [data-kick-target]').forEach((node) => node.addEventListener('click', () => {
    const targetUserId = node.getAttribute('data-kick-target');
    closeModal();
    sendRoomCmd('voteKick', 'VoteKickRequest', { roomId: S.roomId, targetUserId, agree: true });
  }));
}

// voteKick 参与进行中的踢人投票；目标以服务端当前投票为准，故传空。
function voteKick(agree) {
  if (!S.roomId) return;
  sendRoomCmd('voteKick', 'VoteKickRequest', { roomId: S.roomId, targetUserId: '', agree: !!agree });
}

// onKickVoteResult 处理一轮踢人投票结束：通过后目标会收到 kicked 的 RoomClosed。
function onKickVoteResult(result) {
  if (!result) return;
  const target = seatName(result.targetSeat);
  if (result.passed) {
    toast(`${target} 已被请出房间`);
    log(`踢人投票通过，${target} 已离开房间`);
    return;
  }
  const rejector = Number(result.rejectorSeat) >= 0 ? seatName(result.rejectorSeat) : '有玩家';
  toast(`${rejector} 拒绝了踢出 ${target} 的投票`, true);
  log(`踢人投票被 ${rejector} 拒绝`);
  renderRoom();
}

// inSession 表示一场牌局已开打（行牌或局间）：禁止自由退出与房主单方解散，只能投票。
function inSession() {
  return S.room?.status === 'playing' || S.room?.status === 'between_rounds';
}

function dissolveRoom() {
  if (!S.roomId) return;
  if (S.room?.matchmaking) {
    toast('匹配房没有房主，无法解散房间', true);
    return;
  }
  if (inSession()) {
    openVoteDissolveConfirm();
    return;
  }
  openSessionSummaryModal(roomSummaryFromState(), '确认解散房间？',
    '本场未打完的局将提前结束。', '确认解散',
    () => sendRoomCmd('dissolve', 'DissolveRoomRequest', { roomId: S.roomId }));
}

function leaveRoom() {
  // 匹配场允许行牌中退出：座位保留并由服务端普通托管代打，本场结束前重新匹配可回原座。
  if (inSession()) {
    if (!S.room?.matchmaking) {
      toast('牌局进行中不能退出房间，请发起解散投票', true);
      return;
    }
    openModal(`<div class="modal-mask"><div class="modal">
      <h2>退出牌局？</h2>
      <div class="modal-sub">退出后本局由托管代打，本场结束前重新匹配可回到原座位。</div>
      <div class="modal-actions">
        <button class="btn ghost" data-close>取消</button>
        <button class="btn primary" data-leave-confirm>退出房间</button>
      </div></div></div>`);
    $('#modal-root [data-leave-confirm]').addEventListener('click', () => {
      closeModal();
      doLeaveRoom();
    });
    return;
  }
  doLeaveRoom();
}

// doLeaveRoom 通知服务端离房并回到大厅。
function doLeaveRoom() {
  // 离开必须通知服务端并清空恢复信息，否则后续 RoomState / Welcome 会把玩家拉回房间。
  if (S.roomId) sendRoomCmd('leave', 'LeaveRoomRequest', { roomId: S.roomId });
  S.auto = false;
  clearRoomState();
  showView('lobby');
  renderRecentRoom();
}

function clearRoomState() {
  S.room = null;
  S.game = null;
  S.lastResult = null;
  S.lastSession = null;
  S.pendingSession = null;
  S.roomId = null;
  S.competitionId = '';
  S.epoch = 0;
  S.lastSeq = 0;
  S.resumeToken = '';
  S.selectedCard = null;
  S.locationModalOpen = false;
  S.locationConfirmSent = false;
  S.logs = [];
  S.pendingIntent = null;
  S.auto = false;
  S.trusteeMode = '';
  S.autoKey = '';
  S.autoReadyAt = 0;
  setStored('roomId', null);
  setStored('resumeToken', null);
  setStored('epoch', null);
  setStored('lastSeq', null);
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

const KIND_CONTROL = 1;
const KIND_ROOM = 2;
const KIND_GAME = 3;

// openRoomSocket 先取一次性 ticket，再建立二进制 WebSocket。大厅与房间共用这一条连接。
async function openRoomSocket() {
  if (!S.session) { toast('请先登录', true); return false; }
  if (S.replaced) {
    toast('账号已在其他端登录，请刷新页面重新登录', true);
    return false;
  }
  if (S.socket && (S.socket.readyState === WebSocket.CONNECTING || S.socket.readyState === WebSocket.OPEN)) {
    return true;
  }
  if (S.socketPending) return true;

  const gen = ++S.socketGen;
  S.socketPending = true;
  S.intentionalClose = false;
  S.helloReady = false;
  S.socketReady = false;
  setConnStatus('实时连接：连接中', 'pending');

  let ticket;
  try {
    ticket = await fetchWSTicket();
  } catch (err) {
    if (gen === S.socketGen) S.socketPending = false;
    if (err.status === 401) return false; // forceRelogin 已回登录页
    // 403：资料未完善等不可恢复原因，不重连，避免刷票据。
    if (err.status === 403) {
      setConnStatus('实时连接：资料未完善', 'error');
      toast(err.message, true);
      return false;
    }
    setConnStatus('实时连接：连接失败', 'error');
    toast('获取连接票据失败：' + err.message, true);
    scheduleReconnect();
    return false;
  }
  if (gen !== S.socketGen || !S.session) {
    if (gen === S.socketGen) S.socketPending = false;
    return false;
  }
  S.socketPending = false;

  const wsBase = S.wsBase || S.apiBase.replace(/^http/, 'ws');
  let ws;
  try {
    // ticket 走 WebSocket 子协议而不是 URL 查询串，避免被代理/访问日志记录后重放。
    ws = new WebSocket(`${wsBase}/ws`, [`daer-ticket.${ticket}`]);
  } catch (err) {
    setConnStatus('实时连接：连接失败', 'error');
    toast('无法连接实时对局：' + err.message, true);
    scheduleReconnect();
    return false;
  }
  ws.binaryType = 'arraybuffer';
  S.socket = ws;
  S.socketReady = false;

  ws.onopen = () => {
    if (S.socket !== ws) return;
    S.socketReady = true;
    setConnStatus('实时连接：握手中', 'pending');
    sendControl('hello', 'Hello', {
      protocolVersion: 1,
      clientVersion: 'web-client',
      deviceId: S.session.deviceId || '',
    });
  };
  ws.onmessage = (event) => {
    if (S.socket !== ws) return;
    processWSMessage(event.data);
  };
  ws.onclose = (event) => {
    if (S.socket !== ws) return;
    S.socket = null;
    S.socketReady = false;
    S.helloReady = false;
    stopSocketTimers();
    if (S.intentionalClose) return;
    // 4001：账号在别处建立了新连接，本端不再重连。
    if (event && event.code === 4001) { handleSessionReplaced(); return; }
    // 4003：账号被封禁，服务端已踢下线，不再重连。
    if (event && event.code === 4003) { handleAccountBanned(); return; }
    // 4000：服务端要求本端下线（如主动登出），不重连。
    if (event && event.code === 4000) { setConnStatus('实时连接：已断开', 'error'); return; }
    if (S.room && S.room.status === 'dissolved') return;
    setConnStatus('实时连接：重连中', 'warn');
    toast(S.roomId ? '与服务器的连接已断开，正在重连…' : '实时连接已断开，正在重连…', true);
    scheduleReconnect();
  };
  ws.onerror = () => { /* onclose 统一处理 */ };
  return true;
}

// handleSessionReplaced 处理同账号新连接顶替：停止重连并引导重新登录，
// 避免停留在"大厅按钮可点但一发就失败"的死界面。
function handleSessionReplaced() {
  S.replaced = true;
  S.intentionalClose = true;
  S.reconnectAttempts = 0;
  if (S.reconnectTimer) { clearTimeout(S.reconnectTimer); S.reconnectTimer = null; }
  S.pendingIntent = null;
  setConnStatus('实时连接：已在其他端登录', 'error');
  forceRelogin('账号已在其他端登录，请重新登录');
}

// handleAccountBanned 处理封禁踢下线：停止重连并回到登录页，重复登录会被服务端拒绝。
function handleAccountBanned() {
  S.intentionalClose = true;
  S.reconnectAttempts = 0;
  if (S.reconnectTimer) { clearTimeout(S.reconnectTimer); S.reconnectTimer = null; }
  S.pendingIntent = null;
  setConnStatus('实时连接：账号已被封禁', 'error');
  forceRelogin('账号已被封禁，请联系客服处理');
}

function closeSocket() {  S.intentionalClose = true;
  // 递增代次，取消尚未完成的换票/建连流程。
  S.socketGen += 1;
  S.socketPending = false;
  if (S.reconnectTimer) { clearTimeout(S.reconnectTimer); S.reconnectTimer = null; }
  stopSocketTimers();
  if (S.socket) {
    try { S.socket.close(); } catch (_) {}
  }
  S.socket = null;
  S.socketReady = false;
  S.helloReady = false;
}

function stopSocketTimers() {
  if (S.ackTimer) { clearInterval(S.ackTimer); S.ackTimer = null; }
  if (S.heartbeatTimer) { clearInterval(S.heartbeatTimer); S.heartbeatTimer = null; }
}

const RECONNECT_MAX_ATTEMPTS = 8;

function scheduleReconnect() {
  if (S.reconnectTimer) return;
  // 大厅也保持常驻连接，因此不再要求 S.roomId。
  if (!S.session || S.intentionalClose || S.replaced) return;
  if (S.reconnectAttempts >= RECONNECT_MAX_ATTEMPTS) {
    toast('无法恢复与服务器的连接，请刷新页面重试', true);
    setConnStatus('实时连接：连接失败', 'error');
    return;
  }
  const attempt = S.reconnectAttempts;
  S.reconnectAttempts += 1;
  const base = Math.min(30000, 1000 * Math.pow(2, attempt));
  const delay = Math.round(base * (0.85 + Math.random() * 0.3));
  S.reconnectTimer = setTimeout(async () => {
    S.reconnectTimer = null;
    if (!S.session || S.intentionalClose || S.replaced) return;
    try {
      await refreshSession();
    } catch (err) {
      if (err.status === 401) return; // forceRelogin 已回登录页
      // 网络类错误仍尝试直接换票连接。
    }
    if (!S.session || S.intentionalClose || S.replaced) return;
    await openRoomSocket();
  }, delay);
}

function varintSize(n) {
  let size = 1;
  while (n > 127) { n >>>= 7; size++; }
  return size;
}
function writeUvarint(buf, off, n) {
  while (n > 127) { buf[off++] = (n & 127) | 128; n >>>= 7; }
  buf[off] = n;
}
function readUvarint(buf, off) {
  let value = 0;
  let shift = 0;
  for (let i = off; i < buf.length; i++) {
    const b = buf[i];
    value |= (b & 127) << shift;
    if ((b & 128) === 0) return [value >>> 0, i + 1];
    shift += 7;
    if (shift > 35) break;
  }
  return [-1, off];
}
function writeU16(buf, off, v) { buf[off] = (v >>> 8) & 255; buf[off + 1] = v & 255; }
function readU16(buf, off) { return (buf[off] << 8) | buf[off + 1]; }
function writeU32(buf, off, v) {
  buf[off] = (v >>> 24) & 255; buf[off + 1] = (v >>> 16) & 255;
  buf[off + 2] = (v >>> 8) & 255; buf[off + 3] = v & 255;
}
function readU32(buf, off) {
  return (((buf[off] << 24) | (buf[off + 1] << 16) | (buf[off + 2] << 8) | buf[off + 3]) >>> 0);
}

function nextMsgId() {
  S.cid += 1;
  return `c${Date.now().toString(36)}-${S.cid}`;
}

// sendFrame 按 8 字节定长帧头 + uvarint 长度前缀发送一帧。
function sendFrame(kind, payloadType, value) {
  if (!S.socket || S.socket.readyState !== WebSocket.OPEN) return false;
  const payload = encode(payloadType, value);
  S.sseq = (S.sseq + 1) >>> 0;
  const frame = new Uint8Array(8 + payload.length);
  frame[0] = 1;
  frame[1] = kind;
  writeU16(frame, 2, S.epoch & 0xffff);
  writeU32(frame, 4, S.sseq);
  frame.set(payload, 8);
  const prefix = varintSize(frame.length);
  const out = new Uint8Array(prefix + frame.length);
  writeUvarint(out, 0, frame.length);
  out.set(frame, prefix);
  S.socket.send(out);
  return true;
}

function sendControl(command, type, payload = {}) {
  return sendFrame(KIND_CONTROL, 'Control', { [command]: payload });
}

function sendRoomCmd(command, payloadType, payload = {}) {
  if (!S.socketReady) {
    toast('连接尚未就绪，请稍后重试', true);
    return false;
  }
  return sendFrame(KIND_ROOM, 'RoomCmd', { clientMsgId: nextMsgId(), [command]: payload });
}

const OP_FIELD = {
  // protobuf.js 的 fromObject 只识别 camelCase 字段名，多词 oneof 字段必须用驼峰。
  [OP_READY]: 'ready',
  [OP_LOCATION_CONFIRM]: 'locationConfirm',
  [OP_DISCARD]: 'discard',
  [OP_SELF_WIN]: 'selfDrawWin',
  [OP_QUAD]: 'declareQuad',
  [OP_HU]: 'claimHu',
  [OP_PENG]: 'claimPeng',
  [OP_CHI]: 'claimChi',
  [OP_ZHAO]: 'claimZhao',
  [OP_PASS]: 'pass',
  [OP_DECLARE_BAO]: 'declareBao',
  [OP_VOICE]: 'voice',
};

function sendOp(type, payload = {}) {
  if (!S.socket || !S.helloReady) {
    toast('连接尚未就绪，请稍后重试', true);
    return false;
  }
  const field = OP_FIELD[type];
  if (!field) throw new Error('未知操作码 ' + type);
  if (field === 'ready' || field === 'locationConfirm') {
    return sendRoomCmd(field, payloadTypeFor(type), payload);
  }
  return sendFrame(KIND_GAME, 'GameCmd', { clientMsgId: nextMsgId(), [field]: payload });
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

async function processWSMessage(data) {
  let buf;
  try {
    if (data instanceof ArrayBuffer) buf = new Uint8Array(data);
    else if (data instanceof Blob) buf = new Uint8Array(await data.arrayBuffer());
    else return;
  } catch (err) {
    console.error('读取消息失败', err);
    return;
  }
  let off = 0;
  while (off < buf.length) {
    const [size, next] = readUvarint(buf, off);
    if (size <= 0 || next + size > buf.length) break;
    handleFrame(buf.subarray(next, next + size));
    off = next + size;
  }
}

function handleFrame(frame) {
  if (frame.length < 8 || frame[0] !== 1) return;
  const kind = frame[1];
  const epoch = readU16(frame, 2);
  const seq = readU32(frame, 4);
  const payload = frame.subarray(8);
  if (epoch > 0 && epoch !== S.epoch) {
    S.epoch = epoch;
    S.lastSeq = 0;
  }
  if (kind === KIND_CONTROL) {
    handleControl(payload);
    return;
  }
  if (seq > 0) {
    S.lastSeq = seq;
    setStored('epoch', String(epoch));
    setStored('lastSeq', String(seq));
    startAckTimer();
  }
  handleRoomEvent(decode('RoomEvent', payload));
}

function startAckTimer() {
  if (S.ackTimer) return;
  S.ackTimer = setInterval(() => {
    if (S.socketReady && S.helloReady) sendControl('ack', 'Ack', { epoch: S.epoch, seq: S.lastSeq });
  }, 1500);
}

function startHeartbeat(intervalMs) {
  if (S.heartbeatTimer) {
    clearInterval(S.heartbeatTimer);
    S.heartbeatTimer = null;
  }
  // 0 表示连接保活由服务端主动 Ping/Pong 负责，客户端无需发送心跳。
  const every = Number(intervalMs) || 0;
  if (every <= 0) return;
  S.heartbeatTimer = setInterval(() => {
    if (S.socketReady && S.helloReady) sendControl('heartbeat', 'Heartbeat', { clientMs: Date.now() });
  }, Math.max(5000, every));
}

function handleControl(payload) {
  const ctl = decode('Control', payload);
  switch (ctl.body) {
    case 'welcome': {
      S.sessionId = ctl.welcome.sessionId || '';
      S.lastServerMs = Number(ctl.welcome.serverMs) || 0;
      S.helloReady = true;
      setConnStatus('实时连接：在线', 'ok');
      const reconnected = S.reconnectAttempts > 0;
      S.reconnectAttempts = 0;
      if (reconnected) {
        toast('连接已恢复');
        log('连接已恢复');
      }
      startHeartbeat(ctl.welcome.heartbeatIntervalMs);
      // 换设备登录时本地没有房间信息，但服务端仍保留座位：自动恢复，避免丢失牌局。
      const hintRoom = ctl.welcome.roomId || '';
      if (hintRoom && !S.room && !S.pendingIntent && !stored('roomId') && !S.roomHintOffered) {
        S.roomHintOffered = true;
        S.resumeToken = '';
        S.epoch = 0;
        S.lastSeq = 0;
        setStored('roomId', hintRoom);
        beginIntent({ kind: 'resume', roomId: hintRoom }, { toast: `检测到未结束的房间 ${hintRoom}，正在恢复…` });
      }
      onSocketReady();
      break;
    }
    case 'heartbeat':
      S.lastServerMs = Number(ctl.heartbeat.serverMs) || 0;
      break;
    case 'go_away':
      toast('服务器请求重连…', true);
      closeSocket();
      S.intentionalClose = false;
      scheduleReconnect();
      break;
    case 'error':
      handleWireError(ctl.error);
      break;
    default:
      break;
  }
}

function onSocketReady() {
  const intent = S.pendingIntent;
  S.pendingIntent = null;
  if (intent) {
    if (intent.kind === 'create') {
      sendRoomCmd('create', 'CreateRoomRequest', intent.req);
    } else if (intent.kind === 'join') {
      const geo = Number.isFinite(intent.lat) ? { lat: intent.lat, lng: intent.lng } : geoCoords();
      const invite = S.invite && S.invite.roomId === intent.roomId ? S.invite : null;
      sendRoomCmd('join', 'JoinRoomRequest', {
        roomId: intent.roomId,
        ...geo,
        joinSource: intent.joinSource || (invite ? JOIN_SOURCE_INVITE_LINK : JOIN_SOURCE_ROOM_ID),
        inviterNickname: intent.inviterNickname || (invite ? invite.inviter : ''),
      });
      S.invite = null;
    } else if (intent.kind === 'match') {
      sendRoomCmd('match', 'MatchRoomRequest', intent.req || {});
    } else if (intent.kind === 'resume') {
      sendControl('resume', 'Resume', {
        roomId: intent.roomId, epoch: S.epoch, lastSeq: S.lastSeq, resumeToken: S.resumeToken || '',
      });
    }
    return;
  }
  if (S.roomId) {
    sendControl('resume', 'Resume', {
      roomId: S.roomId, epoch: S.epoch, lastSeq: S.lastSeq, resumeToken: S.resumeToken || '',
    });
  }
}

function handleWireError(err) {
  const code = Number(err.code) || 0;
  const text = err.message || `操作失败（错误码 ${code}）`;
  console.warn('服务端错误', code, err.message);

  if (code >= 1000 && code < 2000) {
    toast(text, true);
    closeSocket();
    S.intentionalClose = false;
    scheduleReconnect();
    return;
  }
  // 2003：仍在上一个房间里（如行牌中退出但座位保留），保留恢复信息并提示回到原房间。
  if (code === 2003 && stored('roomId')) {
    toast('你还在上一个房间中，请点「回到上次房间」继续，或等本局结束', true);
    S.room = null;
    S.game = null;
    S.lastResult = null;
    S.selectedCard = null;
    S.roomId = null;
    showView('lobby');
    renderRecentRoom();
    return;
  }
  // 牌局中的退出/解散限制与投票冷却，给出可直接照做的提示。
  if (code === 2008) {
    toast('牌局进行中解散需要所有在线玩家同意，请先发起解散投票', true);
    return;
  }
  if (code === 2009) {
    toast('牌局进行中不能退出房间，请发起解散投票', true);
    return;
  }
  if (code === 2010) {
    toast('解散投票冷却中，请稍后再试', true);
    return;
  }
  const roomGone = [2001, 2002, 2003, 2005, 2006].includes(code);
  if (roomGone) {
    // 房间已不存在/已解散时避免把英文原文（room not found）直接弹给用户。
    const friendly = (code === 2001 || code === 2006) ? '房间已不存在或已结束，已回到大厅' : text;
    toast(friendly, true);
    clearRoomState();
    showView('lobby');
    renderRecentRoom();
    return;
  }
  // 2007 在房间壳阶段（还没有任何玩家数据）说明进房/恢复被拒，回大厅避免卡在空房间。
  if (code === 2007 && S.room && (!S.room.players || S.room.players.length === 0)) {
    toast(text, true);
    clearRoomState();
    showView('lobby');
    renderRecentRoom();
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
}

function handleRoomEvent(ev) {
  switch (ev.body) {
    case 'room':
      onRoomState(ev.room);
      break;
    case 'start':
      onGameStart(ev.start);
      break;
    case 'state':
      onGameState(ev.state);
      break;
    case 'result':
      onGameResult(ev.result);
      break;
    case 'sessionResult':
      onSessionResult(ev.sessionResult);
      break;
    case 'voice':
      onVoiceEvent(ev.voice);
      break;
    case 'location_conflict':
      onLocationConflict(ev.locationConflict);
      break;
    case 'snapshot':
      onRoomSnapshot(ev.snapshot);
      break;
    case 'closed':
      onRoomClosed(ev.closed);
      break;
    case 'voteResult':
      onVoteResult(ev.voteResult);
      break;
    case 'kickVoteResult':
      onKickVoteResult(ev.kickVoteResult);
      break;
    default:
      break;
  }
}

const ROOM_CLOSED_REASON = {
  finished: '本场已结束',
  dissolved: '房主解散了房间',
  voted: '全员同意解散，房间已关闭',
  owner_offline: '房主掉线超时，房间已解散',
  timeout: '房间长时间无行动，已自动解散',
  banned: '有玩家因账号封禁，牌局已结束',
  kicked: '你已被请出房间',
};

function onRoomClosed(closed) {
  const reason = closed?.reason || '';
  const summary = closed?.summary || null;
  // 换桌离开是主动行为：静默清理，随后服务端会下发新房间快照。
  if (reason === 'left') {
    clearRoomState();
    showView('lobby');
    renderRecentRoom();
    return;
  }
  const finished = reason === 'finished';
  const subtitle = ROOM_CLOSED_REASON[reason] || '房间已关闭，已返回大厅';
  const hasScores = !!(summary && (summary.scores || []).length);
  clearRoomState();
  showView('lobby');
  renderRecentRoom();
  if (hasScores) {
    openSessionSummaryModal(summary, finished ? '本场已结束' : '房间已解散', subtitle, '返回大厅', null);
  } else {
    toast(subtitle, true);
  }
}

// onVoteResult 处理一轮解散投票结束：拒绝时提示是谁拒绝，通过后等待 RoomClosed。
function onVoteResult(result) {
  if (!result) return;
  const initiator = seatName(result.initiatorSeat);
  if (result.passed) {
    toast('全员同意解散，房间即将关闭');
    log(`${initiator} 发起的解散投票已通过`);
    return;
  }
  const rejector = Number(result.rejectorSeat) >= 0 ? seatName(result.rejectorSeat) : '有玩家';
  toast(`${rejector} 拒绝了 ${initiator} 发起的解散投票`, true);
  log(`解散投票被 ${rejector} 拒绝，10 秒后可再次发起`);
  renderRoom();
}

/* ============================== 事件 ============================== */

function onRoomState(room) {
  const prev = S.room;
  S.room = room;
  // 确认已被服务端接受后清空本地标记，下一次（如新玩家进房）需要重新确认时可正常弹窗。
  const selfNow = selfRoomPlayer();
  if (selfNow && selfNow.locationConfirmed) S.locationConfirmSent = false;
  // 以服务端下发的托管模式为准，支持多端同步；自动托管由服务端代打，不改变手动模式。
  if (selfNow) {
    S.trusteeMode = selfNow.trusteeMode || '';
    S.auto = !!S.trusteeMode;
    if (S.auto) maybeAutoReady();
  }
  if (room.roomId) {
    S.roomId = room.roomId;
    setStored('roomId', room.roomId);
  }
  if (room.competitionId) S.competitionId = room.competitionId;
  showView('room');
  if (room.status === 'dissolved') {
    log('房间已结束');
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
  if (snapshot.hasLastSession) {
    S.lastSession = snapshot.lastSession;
    renderRoom();
  }
}

function onLocationConflict(event) {
  const names = (event.nicknames || []).filter(Boolean);
  const reasons = (event.reasons || []).filter(Boolean);
  const level = Number(event.riskLevel || 0);
  if (!names.length && !reasons.length) return;
  const prefix = level >= 2 ? '高风险提示' : '风控提示';
  const detail = reasons.length ? reasons.join('、') : `${names.join('、')} 位置相近`;
  const text = `${prefix}：${detail}（仅提示，不影响开局）`;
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
  S.autoReadyAt = 0;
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
  S.locationConfirmSentAt = Date.now();
  const modal = $('#modal-root .modal');
  if (modal) {
    modal.innerHTML = '<h2>已提交确认</h2><div class="modal-sub">等待其他玩家确认后自动开局。</div>';
  }
  renderLocationWarning();
}

function renderRoom() {
  clearPendingButtons();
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
  $('#room-training').classList.toggle('hidden', !S.room.training);
  $('#room-competition').textContent = S.competitionId ? '· 比赛 ' + S.competitionId : '';

  const self = selfRoomPlayer();
  const isMatchRoom = !!S.room.matchmaking;
  const isOwner = !isMatchRoom && self && S.room.ownerId === S.session.userId;
  const session = inSession();
  const hasVote = !!S.room.dissolveVote;
  const canVoteKick = !!S.room.status && S.room.status === 'waiting' && !isMatchRoom && !S.room.training
    && !S.room.kickVote && (S.room.players || []).length >= 3 && !!self;
  $('#btn-vote-kick').classList.toggle('hidden', !canVoteKick);
  $('#btn-dissolve').classList.toggle('hidden', !isOwner || session || isMatchRoom);
  // 匹配场允许行牌中退出（托管保留座位），好友房仍只在准备阶段显示。
  $('#btn-leave').classList.toggle('hidden', session && !isMatchRoom);
  $('#btn-vote-dissolve').classList.toggle('hidden', !session || hasVote || isMatchRoom);
  const canChangeTable = !!S.room.matchmaking && !session && Number(S.room.currentRound || 0) === 0;
  $('#btn-change-table').classList.toggle('hidden', !canChangeTable);
  $('#btn-auto').textContent = trusteeLabel(S.trusteeMode);
  $('#btn-auto').classList.toggle('primary', !!S.trusteeMode);

  renderPlayersPanel();
  renderTotalDeltas();
  renderRulesSummary();
  renderTable();
  renderReadyBar();
  renderVoteBar();
  syncLocationConfirmUI();
  renderLog();
  updateDeadlines();
}

function renderPlayersPanel() {
  const box = $('#players-panel');
  const players = [...(S.room?.players || [])].sort((a, b) => Number(a.seat) - Number(b.seat));
  if (!players.length) {
    // 房间壳先于权威数据渲染，这里用骨架占位，避免"暂无玩家"造成可点但无效的错觉。
    const slots = Number(S.room?.maxPlayers || 3);
    box.innerHTML = Array.from({ length: slots }, (_, i) =>
      `<div class="player-row skeleton"><div class="player-seat">${i + 1}</div><div class="player-main"><div class="player-name muted">加载中…</div></div></div>`
    ).join('');
    return;
  }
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
    if (Number(p.joinSource) === JOIN_SOURCE_INVITE_LINK) {
      const inviter = String(p.inviterNickname || '').trim();
      tags.push(`<span class="tag invite">邀请${inviter ? '·' + esc(inviter) : ''}</span>`);
    }
    if (p.ready) tags.push('<span class="tag ready">已准备</span>');
    const offlineDeadline = Number(p.offlineDeadlineMs || 0);
    if (p.left) {
      tags.push('<span class="tag warn">已退出·托管</span>');
    } else if (p.trustee) {
      tags.push('<span class="tag warn">托管中</span>');
    } else if (offlineDeadline > 0) {
      const offlineLabel = inSession() ? '托管' : '退出';
      const remain = Math.max(0, offlineDeadline - Date.now());
      tags.push(`<span class="tag warn" data-offline-deadline="${offlineDeadline}" data-offline-label="${offlineLabel}">掉线 ${fmtCountdown(remain)} 后${offlineLabel}</span>`);
    }
    if (conflictIDs.has(p.userId)) {
      tags.push(p.locationConfirmed
        ? '<span class="tag ready">已确认</span>'
        : '<span class="tag warn">待确认</span>');
    }
    if (self) tags.push('<span class="tag">我</span>');
    return `<div class="player-row ${self ? 'self' : ''}">
      <div class="player-seat">${Number(p.seat) + 1}</div>
      ${avatarHtml(p.avatarUrl, p.nickname || p.username)}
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
  const xingwen = Number(rules.region) === 2;
  parts.push(`地区 <b>${xingwen ? '兴文大贰' : '泸州大贰'}</b>`);
  parts.push(`人数 <b>${Number(rules.maxPlayers) === 2 ? '2 人' : (Number(rules.maxPlayers) === 4 ? '4 人（轮庄）' : '3 人')}</b>`);
  if (xingwen) {
    const labels = { 2: '2/3/4', 5: '5/6/7', 10: '10/15/20' };
    parts.push(`底分方案 <b>${labels[Number(rules.baseScore)] || rules.baseScore || 0}</b>`);
  } else {
    const add = Number(rules.baseMode) === 1;
    const start = add ? 3 : 2;
    parts.push(`底分 <b>${add ? '加底' : '不加底'}</b>（10段${start} / 20段${start + 1} / 30段${start + 2}…）`);
  }
  parts.push(`封顶 <b>${rules.scoreCap || 0}</b>`);
  if (!xingwen) parts.push(`恰乱 <b>${QIA_LUAN_LABEL[Number(rules.qiaLuanMode)] || '默认'}</b>`);
  if (rules.selfDrawDouble) parts.push('自摸翻倍');
  if (rules.discardPayAll) parts.push('放炮包赔');
  const specialValues = (rules.specialPlays || []).map((v) => Number(v));
  const combinedBottom = specialValues.includes(10) && specialValues.includes(11);
  const specials = specialValues.filter((v) => !combinedBottom || (v !== 10 && v !== 11)).map((v) => {
    if (v === 7) return xingwen ? '空中飞／水上漂／海底捞／海底炮' : '空中飞';
    return SPECIAL_PLAY_LABELS[v] || '';
  }).filter(Boolean);
  if (combinedBottom) specials.unshift('红堂底');
  if (specials.length) parts.push('特殊：' + specials.join('、'));
  if (specialValues.includes(10) || specialValues.includes(11)) {
    parts.push(`底牌 <b>${Number(rules.bottomReveal) === 2 ? '结束翻' : '开局翻'}</b>`);
  }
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

// sourceCardIndex 返回来源牌在副露中的下标：碰/吃固定最后一张（2），招固定最后一张（3）；
// 比牌、坎、垅等无来源组合返回 -1。该顺序由服务端组装组合时保证。
function sourceCardIndex(kind, fromSeat, count) {
  if (fromSeat < 0) return -1;
  if (kind === 1 || kind === 5) return count === 3 ? 2 : -1; // 碰 / 吃
  if (kind === 3) return count === 4 ? 3 : -1; // 招
  return -1;
}

// meldSourceDir 按牌桌固定布局计算来源箭头朝向：
// 三人房自己底部、下家左侧、上家右侧；二人房唯一对手在上方；
// 四人房自己底部、下家右侧、对家顶部、上家左侧。
function meldSourceDir(ownerSeat, sourceSeat, selfSeat) {
  if (sourceSeat < 0 || sourceSeat === ownerSeat) return '';
  const seatCount = Number(S.room?.maxPlayers || 3);
  if (seatCount === 2) {
    if (ownerSeat === selfSeat) return 'up';
    if (sourceSeat === selfSeat) return 'down';
    return '';
  }
  if (seatCount === 4) {
    const gap = (seat) => ((Number(seat) - Number(selfSeat)) % 4 + 4) % 4;
    const dirs = ['down', 'right', 'up', 'left'];
    const ownerGap = gap(ownerSeat);
    const rel = (gap(sourceSeat) - ownerGap + 4) % 4;
    return dirs[(ownerGap + rel) % 4];
  }
  const gap = (seat) => ((Number(seat) - Number(selfSeat)) % 3 + 3) % 3;
  if (ownerSeat === selfSeat) {
    return gap(sourceSeat) === 1 ? 'left' : 'right';
  }
  if (sourceSeat === selfSeat) {
    return gap(ownerSeat) === 1 ? 'down-right' : 'down-left';
  }
  // 两个对手之间：左家副露看右家朝右，右家副露看左家朝左。
  return gap(ownerSeat) === 1 ? 'right' : 'left';
}

// meldEl 渲染一组副露；有来源时把来源牌排在最前，并在牌下方用箭头指向出牌者。
// options.ownerSeat/selfSeat 用于计算箭头方向；textSource 用于无空间方位时（结算弹窗）改用文字来源。
function meldEl(meld, options = {}) {
  const kind = Number(meld.kind);
  const fromSeat = Number(meld.fromSeat);
  const ownerSeat = Number(options.ownerSeat);
  const selfSeat = Number(options.selfSeat);
  // 比牌整列是独立吃列且无来源座位，展示为「比」。
  const label = kind === 5 && fromSeat === -1 ? '比' : (MELD_LABEL[kind] || '?');
  const cards = meld.cards || [];
  const srcIndex = sourceCardIndex(kind, fromSeat, cards.length);
  // 翻牌自吃/自碰/自招：来源就是自己，画箭头没有意义，用「翻」角标标识。
  const selfFlip = srcIndex >= 0 && fromSeat === ownerSeat;
  // 结算弹窗没有桌面方位，统一用文字标注，不画方向箭头。
  const dir = srcIndex >= 0 && !selfFlip && !options.textSource
    ? meldSourceDir(ownerSeat, fromSeat, selfSeat) : '';
  // 来源牌排在最前，其余牌保持原顺序。
  const order = srcIndex >= 0
    ? [srcIndex, ...cards.map((_, i) => i).filter((i) => i !== srcIndex)]
    : cards.map((_, i) => i);
  const html = order.map((i) => {
    if (i !== srcIndex) return cardEl(cards[i], { small: true, static: true });
    const cardOptions = { small: true, static: true };
    if (selfFlip) {
      cardOptions.corner = '翻';
      cardOptions.cornerClass = 'flip';
    }
    const arrow = dir ? `<span class="src-arrow" data-dir="${dir}" aria-hidden="true"></span>` : '';
    const title = selfFlip ? '翻牌自取' : `来源：${playerName(fromSeat)}`;
    return `<span class="meld-src" title="${esc(title)}">${cardEl(cards[i], cardOptions)}${arrow}</span>`;
  }).join('');
  // 结算弹窗没有桌面方位，改用文字标注来源。
  const note = options.textSource && srcIndex >= 0
    ? `<span class="meld-src-tag">${selfFlip ? '翻牌' : '来源 ' + esc(playerName(fromSeat))}</span>`
    : '';
  const hasSource = !!dir;
  return `<div class="meld${hasSource ? ' has-src' : ''}"><span class="meld-label">${label}</span>${html}${note}</div>`;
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
  if (options.quadPending) cls.push('long-pending');
  const data = options.static ? '' : `data-card="${key}" data-suit="${suit}" data-rank="${Number(card.rank)}"`;
  const badge = options.recommended ? '<span class="rec-badge">荐</span>' : '';
  // 牌河角标：翻=系统自动过的翻牌，打=玩家主动打出的牌；拢=开局待示众的起手垅。
  const corner = options.corner
    ? `<span class="card-corner ${options.cornerClass || ''}">${esc(options.corner)}</span>`
    : (options.quadPending ? '<span class="card-corner long">拢</span>' : '');
  // 二维码：每局小一、大拾各一张带码，胡牌含带码牌 +2 番，牌面用左下角“码”标识。
  const qr = card.qr ? '<span class="card-corner qr">码</span>' : '';
  // 牌面直接用数字本身区分大小写：小写 一~十，大写 壹~拾。
  const rankText = (suit === 2 ? RANKS_UPPER : RANKS)[Number(card.rank)] || card.rank;
  return `<div class="${cls.join(' ')}" ${data}>${badge}${corner}${qr}<span class="card-rank">${rankText}</span></div>`;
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
  // 四人轮庄房轮空时服务端下发 selfSeat=-1，自己的真实座位从房间成员列表取。
  const engineSelfSeat = Number(g.selfSeat);
  const selfRoom = selfRoomPlayer();
  const selfRoomSeat = Number(selfRoom ? selfRoom.seat : engineSelfSeat);
  const sittingOut = engineSelfSeat < 0;
  const observedHand = sittingOut ? g.observedHand : null;
  const observedCards = sortCards(observedHand?.cards || []);
  const players = mergedPlayers(g);
  // 座位方位按实际人数计算：三人房为左侧下家/右侧上家，二人房唯一对手置顶居中，
  // 四人房为右侧下家、顶部对家、左侧上家。
  const seatCount = Number(S.room?.maxPlayers || players.length || 3);
  const gapOf = (seat) => ((Number(seat) - selfRoomSeat) % seatCount + seatCount) % seatCount;
  const opponents = players
    .filter((p) => gapOf(p.seat) !== 0)
    .sort((a, b) => gapOf(a.seat) - gapOf(b.seat));
  const twoPlayer = seatCount === 2;
  const fourPlayer = seatCount === 4;
  $('#table').classList.toggle('two-players', twoPlayer);
  $('#table').classList.toggle('four-players', fourPlayer);
  $('#table').classList.toggle('sitting-out', sittingOut);
  if (fourPlayer) {
    const atGap = (gap) => opponents.find((p) => gapOf(p.seat) === gap) || null;
    renderOpponent($('#seat-right'), atGap(1), selfRoomSeat);
    renderOpponent($('#seat-top'), atGap(2), selfRoomSeat);
    renderOpponent($('#seat-left'), atGap(3), selfRoomSeat);
    // 补齐轮空座位占位：房间成员里未上桌的座位。
    const tableSeats = new Set(opponents.map((p) => Number(p.seat)));
    const outSeat = (S.room?.players || [])
      .map((p) => Number(p.seat))
      .filter((seat) => seat !== selfRoomSeat && !tableSeats.has(seat))
      .sort((a, b) => gapOf(a) - gapOf(b))[0];
    if (Number.isInteger(outSeat)) {
      const node = [$('#seat-right'), $('#seat-top'), $('#seat-left')][gapOf(outSeat) - 1];
      if (node) renderSittingOut(node, outSeat);
    }
  } else {
    const left = twoPlayer ? opponents[0] : (opponents.find((p) => gapOf(p.seat) === 1) || opponents[0]);
    const right = twoPlayer ? null : (opponents.find((p) => gapOf(p.seat) === 2) || opponents[1]);
    renderOpponent($('#seat-left'), left, selfRoomSeat);
    renderOpponent($('#seat-right'), right, selfRoomSeat);
    $('#seat-top').innerHTML = '';
  }

  $('#center-info').innerHTML = `第 <b>${S.room?.currentRound || g.round || 0}</b> 局 · ${PHASE_LABEL[g.phase] || g.phase} · 余牌 <b>${g.wallRemain ?? 0}</b>`;
  $('#last-discard').innerHTML = (g.lastDiscard || []).length
    ? (g.lastDiscard || []).map((c) => cardEl(c, { static: true })).join('')
    : '<span class="muted">--</span>';
  $('#circle-card').innerHTML = g.circleCard
    ? cardEl(g.circleCard, { static: true })
    : '<span class="muted">--</span>';
  const bottomBox = $('#bottom-card');
  if (bottomBox) {
    bottomBox.innerHTML = g.bottomCard
      ? cardEl(g.bottomCard, { static: true })
      : '<span class="muted">--</span>';
  }
  $('#center-meta').innerHTML = centerMetaHtml(Date.now());

  const selfPlayer = sittingOut ? null : players.find((p) => Number(p.seat) === engineSelfSeat);
  const exposedDraws = selfPlayer?.exposedDraws || [];
  const myTurn = !sittingOut && g.phase === 'playing' && Number(g.currentSeat) === engineSelfSeat;
  const rec = recommendation();
  const recDiscard = rec?.action === 'discard' ? rec.card : null;
  // 翻牌不再需要手动打出，轮到自己时直接选择手牌。
  const canDiscardHand = myTurn;
  const declareHint = g.phase === 'declaring'
    ? (g.selfCanSpecialWin
      ? '满足摆牌条件（黑摆 / 三拢四坎），可选择摆牌直接结算'
      : (g.selfCanDeclareBao ? '已下叫，可选择爆牌（叫牌）'
        : (selfPlayer?.declareResponded ? '已表态，等待其他玩家…' : '等待开局声明…')))
    : g.phase === 'dealer_bao'
      ? (g.selfCanDeclareBao ? '首舍后已下叫，可补爆牌' : '等待庄家确认补爆牌…')
      : '';
  $('#self-head').innerHTML = `
    <div>
      <span class="self-name">${esc(playerName(selfRoomSeat))}</span>
      ${sittingOut ? '<span class="tag warn">本局轮空</span>' : ''}
      ${selfPlayer?.isDealer ? '<span class="tag dealer">庄</span>' : ''}
      ${selfPlayer?.bao ? '<span class="tag warn">爆牌</span>' : ''}
      ${g.phase === 'declaring' && selfPlayer?.declareResponded && !(g.selfQuadCards || []).length ? '<span class="tag">已表态</span>' : ''}
      ${selfPlayer?.out ? '<span class="tag out">已胡退出</span>' : ''}
      <span class="hand-count">${sittingOut
        ? (observedHand
          ? `庄家手牌 ${observedCards.length} 张 · 累计 ${fmtDelta(totalDelta(selfRoomSeat))}`
          : `本局由其余三家行牌 · 累计 ${fmtDelta(totalDelta(selfRoomSeat))}`)
        : `手牌 ${(g.selfHand || []).length} 张 · 翻牌 ${exposedDraws.length} 张 · 累计 ${fmtDelta(totalDelta(selfRoomSeat))}`}</span>
    </div>
    <div class="turn-hint">${sittingOut ? '本局醒家，仅可查看庄家手牌' : (declareHint || (myTurn ? (S.auto ? '托管中，自动出牌' : '轮到你打牌（超时自动出牌）') : ''))}</div>`;
  $('#self-melds').innerHTML = (selfPlayer?.melds || [])
    .map((m) => meldEl(m, { ownerSeat: selfRoomSeat, selfSeat: selfRoomSeat })).join('');
  // 翻牌与打牌按顺序合并展示，用「翻」「打」角标区分。
  $('#self-river').innerHTML = riverEls(selfPlayer, '牌河');

  const hand = sortCards(g.selfHand || []);
  const quadPending = new Set((g.selfQuadCards || []).map(cardKey));
  $('#self-hand').innerHTML = sittingOut
    ? (observedHand
      ? `<div class="observed-hand">
          <div class="observed-hand-title">${esc(playerName(observedHand.seat))}（庄家）的手牌 <span>仅醒家可见</span></div>
          <div class="observed-hand-cards">${observedCards.length
            ? handColumnsHTML(observedCards, (c) => cardEl(c, { static: true, noSelect: true }))
            : '<span class="muted">庄家当前无暗手</span>'}</div>
        </div>`
      : '<span class="muted">本局轮空，等待下一局</span>')
    : (hand.length
      ? handColumnsHTML(hand, (c) => cardEl(c, {
        static: !canDiscardHand,
        noSelect: !canDiscardHand,
        recommended: !!recDiscard && cardKey(c) === cardKey(recDiscard),
        quadPending: quadPending.has(cardKey(c)),
      }))
      : '<span class="muted">无手牌</span>');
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

function renderOpponent(node, player, selfSeat) {
  if (!player) { node.innerHTML = ''; return; }
  const g = S.game;
  const active = (g.phase === 'playing' || g.phase === 'claiming' || g.phase === 'dealer_bao')
    && Number(g.currentSeat) === Number(player.seat);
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
    <div class="melds">${(player.melds || []).map((m) => meldEl(m, { ownerSeat: Number(player.seat), selfSeat: Number(selfSeat) })).join('')}</div>
    <div class="discards">${riverEls(player, '牌河')}</div>
  </div>`;
}

// renderSittingOut 渲染四人轮庄房的轮空座位占位。
function renderSittingOut(node, seat) {
  node.innerHTML = `<div class="opponent sitting-out">
    <div class="op-head">
      <span class="op-name">${esc(playerName(seat))}</span>
      <span class="muted">${fmtDelta(totalDelta(seat))}</span>
    </div>
    <div class="op-sub"><span class="tag warn">本局轮空</span></div>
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
  if (selfSeat < 0) {
    // 四人轮庄房的轮空座位本局不具备任何行牌操作。
    box.innerHTML = '<span class="muted">本局轮空，等待下一局</span>';
    return;
  }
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
    // 起手垅已由服务端自动示众，前端不再需要手动亮垅。
    if (g.selfCanSpecialWin) {
      buttons.push(actionButton('摆牌', 'selfwin', 'primary', isRec('self_draw_win')));
      buttons.push(actionButton('过', 'pass', '', isRec('pass')));
    } else if (g.selfCanDeclareBao) {
      buttons.push(actionButton('爆牌（叫牌）', 'declarebao', 'primary', isRec('declare_bao')));
      buttons.push(actionButton('不爆', 'pass', '', isRec('pass')));
    } else if (selfPlayer?.declareResponded) {
      buttons.push('<span class="muted">已表态，等待其他玩家…</span>');
    }
  } else if (g.phase === 'dealer_bao') {
    if (g.selfCanDeclareBao) {
      buttons.push(actionButton('爆牌（叫牌）', 'declarebao', 'primary', isRec('declare_bao')));
      buttons.push(actionButton('不爆', 'pass', '', isRec('pass')));
    } else {
      buttons.push('<span class="muted">等待庄家确认是否补爆牌…</span>');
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
  const lastBtn = $('#btn-last-session');
  if (lastBtn) lastBtn.classList.toggle('hidden', !S.lastSession);
  const players = S.room?.players || [];
  const self = selfRoomPlayer();
  const round = Number(S.room.currentRound || 0);
  const locationPending = Number(S.room.locationConfirmPending || 0) > 0;
  const waitDeadline = Number(S.room.waitDeadlineMs || 0);
  if (waitDeadline > Date.now()) {
    $('#ready-text').innerHTML = `本场已结束，可继续 / 换桌 / 退出（<span data-wait-deadline="${waitDeadline}">${fmtCountdown(waitDeadline - Date.now())}</span> 后房间回收）`;
  } else {
    $('#ready-text').textContent = locationPending
      ? '检测到位置相近，确认后才能开局'
      : (status === 'between_rounds'
        ? `第 ${round} 局结束，所有人准备后开启第 ${round + 1} 局`
        : (round === 0 ? '等待所有玩家准备开始本场' : '等待所有玩家准备'));
  }
  $('#ready-players').innerHTML = players.map((p) =>
    `<span class="ready-chip ${p.ready ? 'ready' : ''}">${esc(p.nickname || p.username || '玩家')}${p.ready ? ' ✓' : ''}</span>`
  ).join('');
  const btn = $('#btn-ready');
  // 房间壳阶段玩家列表为空，此时禁用准备按钮，等待权威 RoomState 到达。
  if (!players.length) {
    btn.disabled = true;
    btn.textContent = '加载中…';
    btn.classList.remove('primary', 'ghost');
    return;
  }
  btn.disabled = false;
  btn.textContent = self?.ready ? '取消准备' : '准备';
  btn.classList.toggle('primary', !self?.ready);
  btn.classList.toggle('ghost', !!self?.ready);
}

// renderVoteBar 渲染牌局中的解散投票面板。
function seatName(seat) {
  const p = (S.room?.players || []).find((x) => Number(x.seat) === Number(seat));
  return p ? (p.nickname || p.username || '玩家') : `座位 ${Number(seat) + 1}`;
}

function voteStandingsText() {
  const room = S.room;
  if (!room) return '';
  const completed = room.status === 'playing'
    ? Math.max(0, Number(room.currentRound || 0) - 1)
    : Number(room.currentRound || 0);
  const parts = [...(room.players || [])]
    .sort((a, b) => Number(a.seat) - Number(b.seat))
    .map((p) => `${esc(p.nickname || p.username || '玩家')} ${fmtDelta(totalDelta(p.seat))}`);
  return `本场已完成 ${completed}/${Number(room.rounds || 0)} 局：${parts.join(' · ')}`;
}

function renderVoteBar() {
  const bar = $('#vote-bar');
  if (!bar) return;
  const kick = S.room?.kickVote;
  const vote = S.room?.dissolveVote;
  const session = inSession();
  bar.classList.toggle('hidden', !(kick || (session && vote)));
  if (kick) {
    renderKickVoteBar(kick);
    return;
  }
  if (!session || !vote) return;
  const self = selfRoomPlayer();
  const agree = (vote.agreeSeats || []).map(seatName);
  const pending = (vote.pendingSeats || []).map(seatName);
  $('#vote-summary').innerHTML =
    `<div><b>解散投票</b>：由 ${esc(seatName(vote.initiatorSeat))} 发起，需所有在线玩家同意</div>
     <div>已同意：${agree.length ? agree.map((n) => esc(n)).join('、') : '—'}</div>
     <div>待表决：${pending.length ? pending.map((n) => esc(n)).join('、') : '—'}</div>
     <div class="vote-standings">${voteStandingsText()}</div>`;
  const selfSeat = self ? Number(self.seat) : -1;
  const canVote = selfSeat >= 0
    && (vote.pendingSeats || []).some((s) => Number(s) === selfSeat);
  const actions = $('#vote-actions');
  if (canVote) {
    actions.innerHTML = '<button class="btn primary" data-vote-agree>同意解散</button><button class="btn ghost" data-vote-reject>拒绝</button>';
    actions.querySelector('[data-vote-agree]').addEventListener('click', () => voteDissolve(true));
    actions.querySelector('[data-vote-reject]').addEventListener('click', () => voteDissolve(false));
  } else {
    actions.innerHTML = '<span class="muted">你已同意，等待其他在线玩家…</span>';
  }
}

// renderKickVoteBar 渲染等待阶段的踢人投票面板；目标只能等待，不能投票。
function renderKickVoteBar(vote) {
  const self = selfRoomPlayer();
  const targetID = vote.targetUserId;
  const isTarget = !!(self && self.userId === targetID);
  const agree = (vote.agreeSeats || []).map(seatName);
  const pending = (vote.pendingSeats || []).map(seatName);
  $('#vote-summary').innerHTML =
    `<div><b>踢人投票</b>：由 ${esc(seatName(vote.initiatorSeat))} 发起，将 ${esc(seatName(vote.targetSeat))} 请出房间</div>
     <div>需除目标外所有成员同意</div>
     <div>已同意：${agree.length ? agree.map((n) => esc(n)).join('、') : '—'}</div>
     <div>待表决：${pending.length ? pending.map((n) => esc(n)).join('、') : '—'}</div>`;
  const actions = $('#vote-actions');
  if (isTarget) {
    actions.innerHTML = '<span class="muted">你正在被投票请出房间，等待其他成员表决…</span>';
    return;
  }
  const selfSeat = self ? Number(self.seat) : -1;
  const canVote = selfSeat >= 0
    && (vote.pendingSeats || []).some((s) => Number(s) === selfSeat);
  if (canVote) {
    actions.innerHTML = '<button class="btn primary" data-kick-agree>同意踢出</button><button class="btn ghost" data-kick-reject>拒绝</button>';
    actions.querySelector('[data-kick-agree]').addEventListener('click', () => voteKick(true));
    actions.querySelector('[data-kick-reject]').addEventListener('click', () => voteKick(false));
  } else {
    actions.innerHTML = '<span class="muted">你已同意，等待其他成员表决…</span>';
  }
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
    text.textContent = `提示：与 ${others} 位置/网络相近，仅作提示，不影响开局`;
  } else if (S.locationConfirmSent) {
    text.textContent = '已记录提示确认';
  } else {
    text.textContent = `提示：${involved.map(nameOf).join('、')} 位置/网络相近，仅作提示，不影响开局`;
  }
  const btn = $('#btn-location-confirm');
  // 风控仅提示，不再要求确认，隐藏确认按钮避免误解。
  if (btn) btn.classList.add('hidden');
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
  // 风控只提示、不阻断：不再弹出强制确认弹窗，仅刷新横幅。
  renderLocationWarning();
  if (S.locationModalOpen) {
    S.locationModalOpen = false;
    closeModal();
  }
}

function updateDeadlines() {
  const now = Date.now();
  // 托管自动准备兜底：房间事件稀疏或首次发送失败时，也按节流周期重试。
  if (S.auto) maybeAutoReady();
  const roomDeadline = Number(S.room?.actionDeadlineAt || 0) * 1000;
  const roomNode = $('#room-deadline');
  if (roomDeadline > now) {
    roomNode.textContent = `房间 ${fmtCountdown(roomDeadline - now)} 后自动解散`;
  } else {
    roomNode.textContent = '';
  }
  // 掉线宽限倒计时：只更新文字，避免每 500ms 重建整个玩家面板。
  $$('#players-panel [data-offline-deadline]').forEach((node) => {
    const deadline = Number(node.dataset.offlineDeadline || 0);
    const label = node.dataset.offlineLabel || '托管';
    if (!deadline) return;
    const remain = deadline - now;
    node.textContent = remain > 0
      ? `掉线 ${fmtCountdown(remain)} 后${label}`
      : `掉线超时，即将${label}`;
  });
  const waitNode = $('#ready-text [data-wait-deadline]');
  if (waitNode) {
    const waitDeadline = Number(waitNode.dataset.waitDeadline || 0);
    const remain = waitDeadline - now;
    waitNode.textContent = remain > 0 ? fmtCountdown(remain) : '0s';
  }
  updateVoteButton(now);
  if (S.game) $('#center-meta').innerHTML = centerMetaHtml(now);
}

// updateVoteButton 控制「投票解散」按钮在冷却期内的禁用与倒计时文案。
function updateVoteButton(now) {
  const btn = $('#btn-vote-dissolve');
  if (!btn) return;
  if (!inSession() || S.room.dissolveVote) return;
  const cooldown = Number(S.room.voteCooldownUntilMs || 0);
  if (cooldown > now) {
    btn.disabled = true;
    btn.textContent = `解散投票（${Math.ceil((cooldown - now) / 1000)}s）`;
  } else {
    btn.disabled = false;
    btn.textContent = '投票解散';
  }
}

// centerMetaHtml 同时用于整表渲染和 500ms 倒计时刷新，保留“当前/打牌”信息。
function centerMetaHtml(now) {
  const g = S.game;
  if (!g) return '';
  const turn = g.phase === 'declaring'
    ? '开局声明中'
    : g.phase === 'dealer_bao'
      ? '庄家首舍后补爆确认'
      : (g.phase === 'playing' || g.phase === 'claiming'
        ? `当前：${esc(playerName(g.currentSeat))}` : '本局结束');
  const discardSeat = g.lastDiscardSeat != null && (g.lastDiscard || []).length
    ? `打牌：${esc(playerName(g.lastDiscardSeat))}` : '';
  return `<span>${turn}</span><span>${discardSeat}</span>${deadlineSpan(now)}`;
}

// waitingNames 返回当前表态窗口仍在等待的玩家名称；excludeSelf 用于避免把本人显示成“等待对象”。
function waitingNames(excludeSelf) {
  const g = S.game;
  if (!g) return '';
  const selfSeat = Number(g.selfSeat);
  return (g.players || [])
    .filter((p) => !p.declareResponded && !(excludeSelf && Number(p.seat) === selfSeat))
    .map((p) => playerName(p.seat))
    .join('、');
}

// selfWaiting 判断本人当前是否仍需要表态。
function selfWaiting() {
  const g = S.game;
  if (!g) return false;
  const self = (g.players || []).find((p) => Number(p.seat) === Number(g.selfSeat));
  return !!self && !self.declareResponded;
}

// countdownClass 让剩余 5 秒内的倒计时高亮。
function countdownClass(remain) {
  return remain <= 5000 ? 'countdown urgent' : 'countdown';
}

// deadlineSpan 适配服务端新增的自由出牌超时：响应/行动共用 claim_deadline_ms。
function deadlineSpan(now) {
  const g = S.game;
  if (g?.phase === 'declaring' || g?.phase === 'dealer_bao') {
    const expire = Number(g.declareDeadlineMs || 0);
    if (!expire) return '';
    const who = waitingNames(true);
    const label = selfWaiting()
      ? '轮到你表态'
      : (who ? `等待 ${who}` : (g.phase === 'dealer_bao' ? '补爆确认倒计时' : '开局声明倒计时'));
    if (expire > now) {
      return `<span class="${countdownClass(expire - now)}">${label}（剩余 ${fmtCountdown(expire - now)}）· 超时按过</span>`;
    }
    return '<span class="countdown">等待超时自动处理…</span>';
  }
  const deadline = Number(g?.claimDeadlineMs || 0);
  if (!deadline || (g.phase !== 'claiming' && g.phase !== 'playing')) return '';
  const selfTurn = g.phase === 'playing' && Number(g.currentSeat) === Number(g.selfSeat);
  if (deadline > now) {
    let label = '行动倒计时';
    if (g.phase === 'claiming') {
      const who = waitingNames(true);
      label = selfWaiting() ? '轮到你响应' : (who ? `等待 ${who}` : '等待响应');
    }
    return `<span class="${countdownClass(deadline - now)}">${label}（剩余 ${fmtCountdown(deadline - now)}）${selfTurn ? ' · 超时自动出牌' : ''}</span>`;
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
  if ($('#btn-ready') && $('#btn-ready').disabled) return;
  S.autoReadyAt = 0;
  markPending('#btn-ready', 6000);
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

function trusteeLabel(mode) {
  if (mode === 'smart') return '托管：智能';
  if (mode === 'normal') return '托管：普通';
  return '托管：关';
}

// toggleAuto 在 关 → 智能托管 → 普通托管 之间循环；出牌统一由服务端执行。
function toggleAuto() {
  if (!S.roomId) return toast('进入房间后才能托管', true);
  const next = S.trusteeMode === '' ? 'smart' : S.trusteeMode === 'smart' ? 'normal' : '';
  S.trusteeMode = next;
  S.auto = next !== '';
  if (!sendRoomCmd('setTrustee', 'SetTrusteeRequest', { enabled: next !== '', mode: next })) {
    S.trusteeMode = '';
    S.auto = false;
  }
  $('#btn-auto').textContent = trusteeLabel(S.trusteeMode);
  $('#btn-auto').classList.toggle('primary', !!S.trusteeMode);
  toast(next === 'smart' ? '已开启智能托管，按推荐出牌'
    : next === 'normal' ? '已开启普通托管，不会主动吃'
      : '已关闭托管');
  if (S.auto) maybeAutoReady();
}

function maybeAutoReady() {
  if (!S.auto) return;
  if (S.modal) return; // 结算弹窗展示期间不自动准备，避免瞬间开启下一局
  const status = S.room?.status;
  if (status !== 'waiting' && status !== 'between_rounds') return;
  const self = selfRoomPlayer();
  if (!self || self.ready) return;
  // ready=true 幂等：网络/状态同步导致失败时，每 2 秒重试一次。
  const now = Date.now();
  if (now < (Number(S.autoReadyAt) || 0)) return;
  S.autoReadyAt = now + 2000;
  setTimeout(() => {
    if (!S.auto) return;
    const current = selfRoomPlayer();
    if (current && !current.ready && (S.room?.status === 'waiting' || S.room?.status === 'between_rounds')) {
      if (!sendOp(OP_READY, { ready: true })) S.autoReadyAt = 0;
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
  // 服务端托管已接管出牌与响应，客户端只保留自动准备，避免重复操作。
  if (!S.auto || S.trusteeMode || !S.game) return;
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
  const key = `${g.phase}:${g.currentSeat}:${g.resultSeq || 0}:${(g.selfHand || []).length}:${exposedDraws.length}:${g.drawAckRequired ? 1 : 0}:${g.selfCanSpecialWin ? 1 : 0}:${g.selfCanDeclareBao ? 1 : 0}:${selfPlayer?.declareResponded ? 1 : 0}:${(g.selfQuadCards || []).map(cardKey).join(',')}:${(g.lastDiscard || []).map(cardKey).join(',')}:${optsSig}:${recSig}`;
  if (S.autoKey === key) return;
  const hadKey = !!S.autoKey;
  S.autoKey = key;
  if (hadKey) S.autoLoop = 0;

  if (g.phase === 'declaring') {
    if (!g.selfCanSpecialWin && !g.selfCanDeclareBao && selfPlayer?.declareResponded) return;
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      // 起手垅已自动示众；托管优先摆牌，其次爆牌，否则按过。
      if (S.game?.selfCanSpecialWin) return sendOp(OP_SELF_WIN);
      if (sendRecommendedAction()) return;
      if (S.game?.selfCanDeclareBao) return sendOp(OP_DECLARE_BAO);
      return sendOp(OP_PASS);
    }, autoDelay());
    return;
  }
  if (g.phase === 'dealer_bao') {
    if (!g.selfCanDeclareBao) return;
    setTimeout(() => {
      if (!S.auto || S.autoKey !== key) return;
      if (sendRecommendedAction()) return;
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
  const pending = S.pendingSession;
  S.pendingSession = null;
  if (pending) setTimeout(() => { if (!S.modal && S.room) openSessionResultModal(pending); }, 0);
  if (S.auto) setTimeout(maybeAutoReady, 80);
}

// 结算页展示单个玩家的手牌、副露（吃/碰/坎/招/垅/比）与翻牌。
// 结算弹窗没有桌面方位，来源改用文字标注而不是箭头。
function resultHandHTML(player) {
  const seat = Number(player.seat);
  const handHtml = (player.hand || []).length
    ? handColumnsHTML(sortCards(player.hand), (c) => cardEl(c, { static: true, small: true }))
    : '<span class="muted">无</span>';
  const meldHtml = (player.melds || []).length
    ? player.melds.map((m) => meldEl(m, {
      ownerSeat: seat, selfSeat: Number(S.game?.selfSeat), textSource: true,
    })).join('')
    : '<span class="muted">无</span>';
  const drawHtml = (player.exposedDraws || []).length
    ? player.exposedDraws.map((c) => cardEl(c, { static: true, small: true })).join('')
    : '<span class="muted">无</span>';
  return `<div class="result-hand-block">
    <div class="result-hand-head">座位 ${seat + 1} · ${esc(playerName(seat))}</div>
    <div class="result-hand-line"><span class="line-label">手牌</span><div class="hand-cards">${handHtml}</div></div>
    <div class="result-hand-line"><span class="line-label">副露</span><div class="melds">${meldHtml}</div></div>
    <div class="result-hand-line"><span class="line-label">翻牌</span><div class="hand-cards">${drawHtml}</div></div>
  </div>`;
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
    // 结束态 GameState 下发所有人的手牌（players[].hand）、副露与翻牌（table.seats[]）。
    hands = mergedPlayers(S.game).map((p) => ({
      seat: Number(p.seat),
      hand: p.hand || [],
      melds: p.melds || [],
      exposedDraws: p.exposedDraws || [],
    }));
  }
  const handRows = hands.length
    ? hands.map(resultHandHTML).join('')
    : `<div class="muted">${S.game?.phase === 'playing'
      ? '血战进行中，手牌与本局副露将在本局全部结束后公示'
      : '本局手牌未公示'}</div>`;

  const patterns = isDraw ? [] : patternLabels(result);
  const pills = [];
  if (!isDraw) {
    pills.push(`<span class="score-pill">得分 <b>${result.points ?? 0}</b></span>`);
    if (result.tier) pills.push(`<span class="score-pill">档位 <b>${esc(result.tier)}</b></span>`);
    if (Number(result.redCount) > 0) pills.push(`<span class="score-pill">红牌 <b>${result.redCount}</b></span>`);
  }
  const tingSeats = (result.tingSeats || []).map((seat) => playerName(seat));
  pills.push(`<span class="score-pill">第 <b>${result.round ?? S.room?.currentRound ?? 0}</b> / ${S.room?.rounds ?? 1} 局</span>`);
  if (tingSeats.length) pills.push(`<span class="score-pill">查叫 <b>${esc(tingSeats.join('、'))}</b></span>`);

  const nextRound = Number(result.round || 0) + 1;
  const isMatchRoom = !!S.room?.matchmaking;
  const winLabel = result.special === 'black_opening'
    ? '起手黑摆'
    : (result.winType === 'self_draw' ? '自摸' : '点炮');
  const html = `<div class="modal-mask"><div class="modal wide">
    <h2>${title}</h2>
    <div class="modal-sub">${isDraw
      ? (tingSeats.length ? '本局荒庄，按查叫结算' : '本局荒庄')
      : `${esc(winnerName)} · ${winLabel}${tingSeats.length ? ' · 含血战查叫' : ''}`}</div>
    ${isDraw ? '' : scoreFormulaHtml(result)}
    <div class="result-score">${pills.join('')}</div>
    ${patterns.length ? `<h3 class="result-section-title">名堂</h3>
      <div class="pattern-list">${patterns.map((p) => `<span class="pattern-tag">${esc(p)}</span>`).join('')}</div>` : ''}
    <table class="table-simple">
      <thead><tr><th>座位</th><th>玩家</th><th>本局</th><th>场累计</th></tr></thead>
      <tbody>${playerRows}</tbody>
    </table>
    <h3 class="result-section-title">手牌与副露</h3>
    <div class="hands-grid result-hands">${handRows}</div>
    <div class="modal-actions">
      <button class="btn" data-close>关闭</button>
      ${!roundEnd ? '<span class="muted">血战继续，等待其他玩家行牌</span>' :
        isMatchRoom ? `<button class="btn primary" data-ready-next>继续游戏</button>
          <button class="btn" data-change-table>换桌</button>
          <button class="btn ghost" data-leave-room>退出</button>` :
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
  const changeBtn = $('#modal-root [data-change-table]');
  if (changeBtn) {
    changeBtn.addEventListener('click', () => {
      closeModal();
      changeTable();
    });
  }
  const leaveBtn = $('#modal-root [data-leave-room]');
  if (leaveBtn) {
    leaveBtn.addEventListener('click', () => {
      closeModal();
      leaveRoom();
    });
  }
  if (S.auto) {
    const dwell = roundEnd ? 6000 : 1500;
    setTimeout(() => { if (S.modal === opened) closeModal(); }, dwell);
  }
}

// scoreFormulaHtml 拆分展示胡息与总倍数，并还原「底分 × 总倍数 → 封顶」的乘法关系。
function scoreFormulaHtml(result) {
  if (!result) return '';
  const rules = S.room?.rules || {};
  const base = Number(rules.baseScore || 0);
  const cap = Number(rules.scoreCap || 0);
  const points = Number(result.points ?? 0);
  // 黑摆是起手直接判定的固定分：只由封顶决定，不计胡息与倍数。
  if (result.special === 'black_opening') {
    return `<div class="score-formula" style="margin:10px 0 4px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);font-size:13px;line-height:1.8">黑摆固定分 <b>${points}</b> <span style="opacity:.55">·</span> 封顶 <b>${cap}</b> <span style="opacity:.55">·</span> 不计胡息与倍数</div>`;
  }
  const hu = Number(result.huShu ?? 0);
  const fan = Number(result.fan ?? 0);
  const eff = effectiveBase(rules, hu);
  const raw = eff * Math.max(1, fan);
  const tier = result.tier || '';
  const mult = fan > 0 ? fan : '1';
  const parts = [
    `胡息 <b>${hu}</b>${tier ? `（${tier}）` : ''}`,
    `倍数 <b>${fan}</b>`,
    `底分 <b>${eff}</b> × ${mult} = <b>${raw}</b>`,
  ];
  if (cap > 0 && raw > cap) parts.push(`封顶 <b>${cap}</b>`);
  parts.push(`得分 <b>${points}</b>`);
  return `<div class="score-formula" style="margin:10px 0 4px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.06);font-size:13px;line-height:1.8">${parts.join(' <span style="opacity:.55">→</span> ')}</div>`;
}

// effectiveBase 按地区规则还原本局底分，用于结算公式展示。
function effectiveBase(rules, hu) {
  if (Number(rules.region) === 2) {
    const base = Number(rules.baseScore || 0);
    let idx = -1;
    if (hu >= 46) idx = 7;
    else if (hu >= 41) idx = 6;
    else if (hu >= 36) idx = 5;
    else if (hu >= 31) idx = 4;
    else if (hu >= 26) idx = 3;
    else if (hu >= 21) idx = 2;
    else if (hu >= 16) idx = 1;
    else if (hu >= 10) idx = 0;
    if (idx < 0) idx = 1; // 无胡按中档（暂定口径）
    return base + idx * (base === 10 ? 5 : 1);
  }
  // 泸州底分阶梯起始值由底分模式固定：不加底 2、加底 3（不信任旧快照里的 baseScore）。
  const base = Number(rules.baseMode) === 1 ? 3 : 2;
  const qia = Number(rules.qiaLuanMode || 1);
  if (hu <= 0) {
    return qia === 2 ? 6 : qia === 3 ? 8 : qia === 4 ? 10 : base + 1;
  }
  if (hu % 10 === 0) {
    if (qia === 2) return hu >= 40 ? 8 : 5;
    if (qia === 3 || qia === 4) return hu >= 40 ? 10 : 8;
  }
  return base + Math.max(0, Math.floor(hu / 10) - 1);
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
  if (result.special) add(PATTERN_LABEL[result.special] || result.special);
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
let shopData = { wallet: {}, ledger: [], recharge: [], items: [], inventory: [] };
let shopOrders = { items: [], cursor: '', loading: false, error: '' };

const RECHARGE_STATUS_LABEL = {
  created: '待支付', paid: '已支付', closed: '已关闭', failed: '支付失败', refunded: '已退款',
};
const LEDGER_REASON_LABEL = {
  recharge: '充值', purchase: '购买道具', refund: '退款', admin: '后台调整',
};

async function showShopModal(tab) {
  if (tab) shopTab = tab;
  shopOrders = { items: [], cursor: '', loading: false, error: '' };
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
    shopData = {
      wallet: walletRes.wallet || {},
      ledger: walletRes.recentLedger || [],
      recharge: rechargeRes.products || [],
      items: itemRes.products || [],
      inventory: inventoryRes.items || [],
    };
    renderShop();
    if (shopTab === 'orders') loadShopOrders(false);
  } catch (err) {
    const body = $('#shop-body');
    if (body) body.textContent = err.message || '加载失败';
  }
}

function orderStatusClass(status) {
  if (status === 'paid') return 'paid';
  if (status === 'created') return 'pending';
  if (status === 'failed' || status === 'closed') return 'bad';
  return '';
}

function renderShopOrders() {
  const box = $('#shop-orders');
  if (!box) return;
  const state = shopOrders;
  const orders = state.items.map((o) => {
    const total = Number(o.diamonds || 0) + Number(o.bonusDiamonds || 0);
    const bonus = Number(o.bonusDiamonds || 0);
    const paidAt = Number(o.paidAt || 0);
    return `<div class="order-row">
      <div class="order-head">
        <span class="order-name">${esc(o.productName || o.productId)}</span>
        <span class="order-status ${orderStatusClass(o.status)}">${esc(RECHARGE_STATUS_LABEL[o.status] || o.status)}</span>
      </div>
      <div class="order-sub">
        <span>订单 ${esc(o.orderId)}</span>
        <span>¥${(Number(o.amountFen || 0) / 100).toFixed(2)}</span>
        <span class="pos">+${total} 钻石${bonus > 0 ? `（含赠送 ${bonus}）` : ''}</span>
      </div>
      <div class="order-sub">
        <span>创建 ${fmtTime(o.createdAt)}</span>
        ${paidAt > 0 ? `<span>支付 ${fmtTime(paidAt)}</span>` : ''}
      </div>
    </div>`;
  }).join('');

  const ledgerRows = (shopData.ledger || []).map((e) => `<div class="ledger-row">
      <span class="ledger-reason">${esc(LEDGER_REASON_LABEL[e.reason] || e.reason)}</span>
      <span class="ledger-ref">${esc(e.refId || '')}</span>
      <b class="${deltaClass(e.delta)}">${fmtDelta(e.delta)}</b>
      <span class="muted">余额 ${Number(e.balanceAfter || 0)} · ${fmtTime(e.createdAt)}</span>
    </div>`).join('');

  let ordersHtml = '';
  if (orders) ordersHtml = orders;
  else if (state.loading) ordersHtml = '<div class="muted">加载中…</div>';
  else if (state.error) ordersHtml = '<div class="muted">加载失败</div>';
  else ordersHtml = '<p class="muted">暂无充值记录，充值成功后会显示在这里。</p>';

  box.innerHTML = `
    <h3 class="shop-section-title" style="margin-top:0">充值记录</h3>
    <div class="order-list">${ordersHtml}</div>
    ${state.error ? `<div class="history-error">${esc(state.error)}${state.items.length ? '' : '<button class="btn ghost small" data-orders-retry>重试</button>'}</div>` : ''}
    <div class="inline-actions">
      ${state.cursor ? `<button class="btn" data-orders-more ${state.loading ? 'disabled' : ''}>${state.loading ? '加载中…' : '加载更多'}</button>` : ''}
    </div>
    <h3 class="shop-section-title">钻石流水</h3>
    <div class="ledger-list">${ledgerRows || '<p class="muted">暂无流水</p>'}</div>`;

  const more = box.querySelector('[data-orders-more]');
  if (more) more.addEventListener('click', () => loadShopOrders(true));
  const retry = box.querySelector('[data-orders-retry]');
  if (retry) retry.addEventListener('click', () => loadShopOrders(false));
}

async function loadShopOrders(append) {
  if (shopOrders.loading) return;
  if (append && !shopOrders.cursor) return;
  shopOrders.loading = true;
  shopOrders.error = '';
  renderShopOrders();
  try {
    const res = await rpc('shop_recharge_list', 'ListRechargeOrdersRequest', 'ListRechargeOrdersResponse', {
      limit: 10,
      cursor: append ? shopOrders.cursor : '',
    });
    const orders = res.orders || [];
    shopOrders.items = append ? shopOrders.items.concat(orders) : orders;
    shopOrders.cursor = res.nextCursor || '';
  } catch (err) {
    shopOrders.error = err.message || '充值记录加载失败';
  } finally {
    shopOrders.loading = false;
    renderShopOrders();
  }
}

function renderShop() {
  const body = $('#shop-body');
  if (!body) return;
  const { wallet, recharge: rechargeProducts, items: itemProducts, inventory } = shopData;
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

  let panel = '';
  if (shopTab === 'recharge') {
    panel = `<div class="shop-grid">${rechargeCards || '<p class="muted">暂无充值档位</p>'}</div>
       <p class="hint">网页端仅用于本地联调；正式充值请在微信小程序内完成。</p>`;
  } else if (shopTab === 'item') {
    panel = `<div class="shop-grid">${itemCards || '<p class="muted">暂无道具商品</p>'}</div>
       <h3 class="shop-section-title">我的道具</h3>
       <div class="shop-inventory">${inventoryRows || '<p class="muted">暂无道具，购买后会出现在这里。</p>'}</div>`;
  } else {
    panel = '<div id="shop-orders"><div class="muted">加载中…</div></div>';
  }

  body.innerHTML = `
    <div class="shop-wallet">
      <div><span class="shop-balance">${balance}</span><span class="muted"> 钻石</span></div>
      <div class="muted">累计充值 ${Number(wallet.totalRecharged || 0)}</div>
    </div>
    <div class="shop-tabs">
      <button class="shop-tab ${shopTab === 'recharge' ? 'active' : ''}" data-tab="recharge">充值钻石</button>
      <button class="shop-tab ${shopTab === 'item' ? 'active' : ''}" data-tab="item">道具商店</button>
      <button class="shop-tab ${shopTab === 'orders' ? 'active' : ''}" data-tab="orders">充值记录</button>
    </div>
    ${panel}`;

  $$('#modal-root [data-tab]').forEach((node) => {
    node.addEventListener('click', () => {
      shopTab = node.dataset.tab;
      renderShop();
      if (shopTab === 'orders') loadShopOrders(false);
    });
  });
  $$('#modal-root [data-buy]').forEach((node) => {
    node.addEventListener('click', () => buyRecharge(node.dataset.buy, node));
  });
  $$('#modal-root [data-item]').forEach((node) => {
    node.addEventListener('click', () => buyItem(node.dataset.item, node.dataset.name, Number(node.dataset.price)));
  });
  if (shopTab === 'orders') renderShopOrders();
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
    const res = await rpc('shop_recharge_create', 'CreateRechargeOrderRequest', 'CreateRechargeOrderResponse', {
      productId,
      // 客户端幂等键：网络重试不会重复入账。
      clientOrderId: crypto.randomUUID ? crypto.randomUUID() : 'rc' + Date.now() + Math.random().toString(36).slice(2),
    });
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

function emptyHistoryState() {
  return {
    cursor: '', items: [], loading: false, error: '',
    filters: { start: '', end: '', competitionId: '' },
  };
}

async function showHistoryModal() {
  S.history = emptyHistoryState();
  openHistoryModal();
  await loadHistoryPage(false);
}

// 详情返回列表时复用此函数，保留筛选条件与已加载分页，不重新请求。
function openHistoryModal() {
  const filters = S.history.filters;
  openModal(`<div class="modal-mask"><div class="modal wide">
    <h2>牌局历史</h2>
    <div class="modal-sub">仅显示你参与过的局，点击查看完整行牌记录；仅可查询最近 30 天</div>
    <div class="filter-row">
      <label class="field">开始日期<input type="date" id="history-start" value="${esc(filters.start)}"></label>
      <label class="field">结束日期<input type="date" id="history-end" value="${esc(filters.end)}"></label>
      <label class="field">所属比赛<select id="history-competition"><option value="">全部比赛</option></select></label>
    </div>
    <div class="range-row">
      <button class="btn ghost small" data-range="7">近 7 天</button>
      <button class="btn ghost small" data-range="30">近 30 天</button>
      <button class="btn ghost small" data-range="0">清空日期</button>
    </div>
    <div id="history-list"><div class="muted">加载中…</div></div>
    <div class="modal-actions">
      <button class="btn" id="history-more" disabled>加载更多</button>
      <button class="btn ghost" data-close>关闭</button>
    </div>
  </div></div>`);
  fillCompetitionSelect($('#history-competition'), '全部比赛');
  const compSelect = $('#history-competition');
  if (compSelect) compSelect.value = filters.competitionId;

  const resetAndLoad = () => {
    readHistoryFilters();
    S.history.cursor = '';
    S.history.items = [];
    S.history.error = '';
    loadHistoryPage(false);
  };
  ['#history-start', '#history-end', '#history-competition'].forEach((sel) => {
    const node = $(sel);
    if (node) node.addEventListener('change', resetAndLoad);
  });
  $$('#modal-root [data-range]').forEach((node) => {
    node.addEventListener('click', () => {
      const days = Number(node.dataset.range);
      if (days > 0) {
        const range = defaultDateRange(days);
        $('#history-start').value = range.start;
        $('#history-end').value = range.end;
      } else {
        $('#history-start').value = '';
        $('#history-end').value = '';
      }
      resetAndLoad();
    });
  });
  $('#history-more').addEventListener('click', () => loadHistoryPage(true));
  renderHistoryList();
}

function readHistoryFilters() {
  S.history.filters = {
    start: $('#history-start')?.value || '',
    end: $('#history-end')?.value || '',
    competitionId: $('#history-competition')?.value || '',
  };
}

async function loadHistoryPage(append) {
  if (S.history.loading) return;
  const filters = S.history.filters;
  const startMs = dateInputToMs(filters.start, false);
  const endMs = dateInputToMs(filters.end, true);
  if (startMs && endMs && startMs >= endMs) {
    toast('开始时间需早于结束时间', true);
    return;
  }
  S.history.loading = true;
  S.history.error = '';
  renderHistoryList();
  try {
    const res = await rpc('game_history_list', 'GameHistoryListRequest', 'GameHistoryListResponse', {
      limit: 20,
      cursor: append ? S.history.cursor : '',
      startMs,
      endMs,
      competitionId: filters.competitionId,
    });
    const rounds = res.rounds || [];
    S.history.items = append ? S.history.items.concat(rounds) : rounds;
    S.history.cursor = res.nextCursor || '';
  } catch (err) {
    S.history.error = err.message || '加载失败';
  } finally {
    S.history.loading = false;
    renderHistoryList();
  }
}

function renderHistoryList() {
  const box = $('#history-list');
  if (!box) return;
  const state = S.history;
  let html = '';
  if (state.items.length) {
    const total = state.items.reduce((sum, r) => sum + Number(r.myDelta || 0), 0);
    html += `<div class="history-summary">已加载 <b>${state.items.length}</b> 局 · 合计 <b class="${deltaClass(total)}">${fmtDelta(total)}</b></div>`;
    html += state.items.map((r) => {
      const comp = r.competitionId ? ` · 比赛 ${esc(r.competitionId)}` : '';
      const reason = r.reason === 'draw' ? '黄庄' : (r.reason === 'aborted' ? '未完成' : '胡牌');
      return `<div class="history-item" data-round-id="${esc(r.roundId)}">
      <div class="history-head">
        <span>房间 ${esc(r.roomId)} · 第 ${r.round}/${r.rounds} 局 ${r.finalRound ? '· 本场结束' : ''}${comp}</span>
        <span class="${deltaClass(r.myDelta)}">${fmtDelta(r.myDelta)}</span>
      </div>
      <div class="history-sub">
        <span>座位 ${Number(r.mySeat) + 1}</span>
        <span>${reason}</span>
        <span>累计 ${fmtDelta(r.myMatchTotal)}</span>
        <span>${fmtTime(r.finishedAt)}</span>
      </div>
    </div>`;
    }).join('');
    if (state.error) html += `<div class="history-error">${esc(state.error)}</div>`;
    else if (state.loading) html += '<div class="muted" style="margin-top:8px">加载中…</div>';
  } else if (state.loading) {
    html = '<div class="muted">加载中…</div>';
  } else if (state.error) {
    html = `<div class="history-error">${esc(state.error)}<button class="btn ghost small" id="history-retry">重试</button></div>`;
  } else {
    html = '<div class="muted">该条件下暂无牌局记录</div>';
  }
  box.innerHTML = html;
  box.querySelectorAll('[data-round-id]').forEach((node) => {
    node.addEventListener('click', () => showHistoryDetail(node.dataset.roundId));
  });
  const retry = $('#history-retry');
  if (retry) {
    retry.addEventListener('click', () => {
      S.history.cursor = '';
      S.history.items = [];
      loadHistoryPage(false);
    });
  }
  const more = $('#history-more');
  if (more) {
    more.disabled = state.loading || !state.cursor;
    more.textContent = state.loading ? '加载中…' : '加载更多';
  }
}

// historyDealHTML 渲染开局发牌回看：手牌按牌面整理，牌墙严格按摸牌顺序编号。
function historyDealHTML(deal, nameOf) {
  if (!deal) {
    return '<div class="muted">该局没有保存开局发牌记录：仅上线后新开的三人局会记录，旧牌局或二人局无法还原。</div>';
  }
  if (!deal.available) {
    return '<div class="muted">发牌记录损坏或不完整，无法展示。</div>';
  }
  const hands = (deal.hands || []).map((h) => {
    const seat = Number(h.seat);
    return `<div class="hand-row">
      <span class="hand-label">${Number(seat) + 1} 号位 · ${esc(nameOf(seat))}</span>
      <div class="hand-cards">${sortCards(h.cards).map((c) => cardEl(c, { static: true })).join('')}</div>
    </div>`;
  }).join('');
  const wall = (deal.wall || []).map((c, i) => `<span class="wall-card"><em>${i + 1}</em>${cardEl(c, { static: true })}</span>`).join('');
  const hash = deal.deckHash ? ` · 摘要 ${esc(deal.deckHash)}` : '';
  return `<div class="result-section-title">初始手牌</div>
    <div class="hands-grid">${hands || '<div class="muted">无</div>'}</div>
    <div class="result-section-title" style="margin-top:12px">底牌（牌墙）顺序</div>
    <div class="history-wall-hint muted">按摸牌顺序排列：第 1 张先摸，最后一张为海底${hash}</div>
    <div class="history-wall">${wall || '<span class="muted">牌墙为空</span>'}</div>`;
}

async function showHistoryDetail(roundId) {
  try {
    const res = await rpc('game_history_get', 'GameHistoryGetRequest', 'GameHistoryGetResponse', { roundId });
    const s = res.summary || {};
    // 历史详情用本局玩家快照映射座位昵称；不能依赖当前房间（大厅进入时房内无数据）。
    const nameBySeat = new Map((res.players || []).map((p) => [Number(p.seat), p.nickname || `玩家${Number(p.seat) + 1}`]));
    const historyPlayerName = (seat) => nameBySeat.get(Number(seat)) || `玩家${Number(seat) + 1}`;
    const players = (res.players || []).map((p) => `<tr>
      <td>${Number(p.seat) + 1}</td>
      <td><div class="player-cell">${avatarHtml(p.avatarUrl, p.nickname, 'player-avatar small')}<span>${esc(p.nickname || '玩家')}</span></div></td>
      <td class="${deltaClass(p.delta)}">${fmtDelta(p.delta)}</td>
      <td class="${deltaClass(p.matchTotal)}">${fmtDelta(p.matchTotal)}</td></tr>`).join('');
    const actions = (res.actions || []).map((a) => {
      const isCompare = a.type === 'chi' && a.detail === '比牌';
      return `<div class="action-line">
      <span class="action-seq">${a.seq}</span>
      <span class="action-type">${isCompare ? '比' : (ACTION_LABEL[a.type] || a.type)}</span>
      <span>${a.seat != null ? esc(historyPlayerName(a.seat)) : ''}${a.sourceSeat != null && Number(a.sourceSeat) >= 0 ? ' ← ' + esc(historyPlayerName(a.sourceSeat)) : ''}</span>
      ${(a.cards || []).map((c) => cardEl(c, { static: true })).join('')}
      ${a.detail && !isCompare ? `<span class="muted">${esc(a.detail)}</span>` : ''}
    </div>`;
    }).join('');
    const compText = s.competitionId ? ` · 比赛 ${esc(s.competitionId)}` : '';
    const resultText = s.reason === 'draw' ? '黄庄'
      : (s.reason === 'aborted' ? '未完成' : `胡牌 · ${esc(historyPlayerName(s.winnerSeat))}`);
    const html = `<div class="modal-mask"><div class="modal wide">
      <h2>牌局详情</h2>
      <div class="modal-sub">房间 ${esc(s.roomId || '')} · 第 ${s.round ?? 0}/${s.rounds ?? 0} 局 · ${fmtTime(s.finishedAt)}${compText}</div>
      <div class="result-score">
        <span class="score-pill">结果 <b>${resultText}</b></span>
        <span class="score-pill">庄家 <b>${Number(res.dealerSeat) + 1}</b> 号位</span>
        <span class="score-pill">胡数 <b>${res.huShu ?? 0}</b></span>
        ${res.special ? `<span class="score-pill">特殊 <b>${esc(PATTERN_LABEL[res.special] || res.special)}</b></span>` : ''}
      </div>
      <table class="table-simple">
        <thead><tr><th>座位</th><th>玩家</th><th>本局</th><th>场累计</th></tr></thead>
        <tbody>${players || '<tr><td colspan="4" class="muted">无</td></tr>'}</tbody>
      </table>
      <details class="history-deal">
        <summary>初始手牌与底牌顺序</summary>
        ${historyDealHTML(res.deal, historyPlayerName)}
      </details>
      <h3 style="margin:16px 0 4px">行牌记录（${(res.actions || []).length} 条）</h3>
      <div class="actions-log">${actions || '<div class="muted">无</div>'}</div>
      <div class="modal-actions">
        <button class="btn" data-back>返回列表</button>
        <button class="btn ghost" data-close>关闭</button>
      </div>
    </div></div>`;
    openModal(html);
    $('#modal-root [data-back]').addEventListener('click', () => {
      openHistoryModal();
    });
  } catch (err) {
    toast(err.message, true);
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

// markPending 禁用提交类按钮防止连点；结果渲染（renderRoom / enterLobby）会立即恢复，
// 兜底超时保证异常路径下按钮不会永久锁死。
function markPending(sel, ms = 10000) {
  const btn = $(sel);
  if (!btn) return;
  btn.disabled = true;
  setTimeout(() => { btn.disabled = false; }, ms);
}

function clearPendingButtons() {
  ['#btn-create', '#btn-join', '#btn-ready'].forEach((sel) => {
    const btn = $(sel);
    if (btn) btn.disabled = false;
  });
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
    setStored('roomId', null);
    setStored('resumeToken', null);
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
  $('#btn-vote-dissolve').addEventListener('click', openVoteDissolveConfirm);
  $('#btn-vote-kick').addEventListener('click', openKickVotePicker);
  $('#btn-invite').addEventListener('click', inviteRoom);
  $('#btn-ready').addEventListener('click', toggleReady);
  $('#btn-last-session').addEventListener('click', () => {
    if (S.lastSession) openSessionResultModal(S.lastSession);
  });
  $('#btn-location-confirm').addEventListener('click', confirmLocation);
  $('#btn-auto').addEventListener('click', toggleAuto);
  $('#btn-change-table').addEventListener('click', changeTable);
  $('#btn-match').addEventListener('click', matchRoom);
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
  parseInviteLink();
  buildSpecialPlays(1);
  syncRulesForm(false);

  const savedServer = stored('server');
  const savedNick = stored('nickname');
  const savedDevice = stored('deviceId');
  $('#login-server').value = savedServer || S.apiBase;
  $('#login-ws-server').value = stored('wsBase') || S.wsBase;
  if (savedNick) $('#login-nickname').value = savedNick;
  if (!savedDevice) {
    $('#login-nickname').value = '玩家' + Math.floor(1000 + Math.random() * 9000);
  } else if (savedNick && stored('auto') === '1') {
    doLogin().catch((err) => { $('#login-error').textContent = err.message; });
  }
}

init();
