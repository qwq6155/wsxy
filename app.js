(function () {
  const CFG = window.GAME_CONFIG;
  const STORAGE_BOARDS_KEY = 'bsp_saved_boards_v2';
  const STORAGE_FORMATIONS_KEY = 'bsp_saved_formations_v2';
  const STORAGE_FAVS_KEY = 'bsp_fav_pieces_v2';
  const STORAGE_BANNED_KEY = 'bsp_banned_traits_v2';
  const STORAGE_IMAGES_KEY = 'bsp_custom_images_v2';
  const STORAGE_LAYOUT_KEY = 'bsp_layout_v2';
  const STORAGE_RANGES_KEY = 'bsp_piece_ranges_v2';
  const STORAGE_EQUIP_KEY = 'bsp_equipment_v2';
  const STORAGE_TIERS_KEY = 'bsp_custom_tiers_v2';

  const state = {
    mode: 'deploy', // 'edit' | 'deploy' | 'range' | 'equip'
    brush: '1', // '0'..'8', 'dir_deploy', 'dir_block'
    brushDir: 0, // 0=右, 1=下, 2=左, 3=上
    isPainting: false,
    rows: 6,
    cols: 6,
    grid: [],
    // "r,c" -> { pieceId, dir, weaponId, itemId, rangeId }
    placedPieces: {},
    selectedLibraryPieceId: CFG.pieces[0]?.id || null,
    selectedCellKey: null,
    dragPayload: null, // { type: 'library'|'board'|'equip', ... }
    dragHoverCellKey: null, // for real-time attack range preview

    // 左侧库状态
    leftLibTab: 'pieces', // 'pieces' | 'equip'
    pieceSearch: '',
    libraryFilter: 'all', // 'all' | 'fav' | traitId
    banBoxOpen: false,
    favoritePieceIds: [],
    bannedTraits: [],

    // 右侧与棋盘叠加状态
    hoveredTraitId: null,
    hoveredCellKey: null,
    showInactiveSynergies: false,
    showAllRanges: false,
    maxPieces: 8, // 8 或 9
    customTiers: {}, // traitId -> [{ level, count, label }]
    phaseFilter: {
      obtain: false,
      prep_start: false,
      battle: true,
      prep_end: false
    },

    // 棋盘缩放与平移
    boardZoom: 1,
    boardPanX: 0,
    boardPanY: 0,
    currentRefImage: '',
    currentTemplateIdx: 0,

    // 攻击范围编辑器状态
    rangeEditorPieceId: CFG.pieces[0]?.id || null,
    rangeEditorPresetId: 'default',
    isPaintingRange: false,
    rangePaintVal: true,
    customPieceRanges: {}, // pieceId -> [{ id, name, cells: [[dr,dc],...] }]

    // 装备库（可自定义名称、类型、目标盟约、图片）
    equipmentList: [],

    // 自定义图片覆盖
    customImages: {}, // "piece:op_001" | "equip:eq_01" -> dataURL
    pendingImageTarget: null,

    // 布局尺寸与收起状态
    layout: {
      leftWidth: 268,
      rightWidth: 256,
      bottomHeight: 146,
      leftCollapsed: false,
      rightCollapsed: false,
      bottomCollapsed: false,
      topCollapsed: false,
      autoExpandBottom: true
    },

    savedBoards: [],
    savedFormations: []
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    btnModeEdit: $('btnModeEdit'),
    btnModeDeploy: $('btnModeDeploy'),
    btnModeRange: $('btnModeRange'),
    btnModeEquip: $('btnModeEquip'),
    btnFocusBoard: $('btnFocusBoard'),
    btnSaveBoard: $('btnSaveBoard'),
    btnSaveFormation: $('btnSaveFormation'),
    btnExportJson: $('btnExportJson'),
    btnExportDataJs: $('btnExportDataJs'),
    btnImportJson: $('btnImportJson'),
    fileImportInput: $('fileImportInput'),
    fileImageInput: $('fileImageInput'),

    panelLeft: $('panelLeft'),
    panelRight: $('panelRight'),
    bottomDock: $('bottomDock'),
    bottomInspector: $('bottomInspector'),
    resizerLeft: $('resizerLeft'),
    resizerRight: $('resizerRight'),
    resizerBottom: $('resizerBottom'),
    btnToggleLeft: $('btnToggleLeft'),
    btnToggleRight: $('btnToggleRight'),
    btnToggleBottom: $('btnToggleBottom'),
    chkAutoExpandBottom: $('chkAutoExpandBottom'),
    chkShowAllRanges: $('chkShowAllRanges'),

    panelEditControls: $('panelEditControls'),
    panelDeployControls: $('panelDeployControls'),
    inputRows: $('inputRows'),
    inputCols: $('inputCols'),
    btnApplySize: $('btnApplySize'),
    btnFillAll: $('btnFillAll'),
    btnClearAllCells: $('btnClearAllCells'),
    brushDirRow: $('brushDirRow'),
    templateList: $('templateList'),
    savedBoardsList: $('savedBoardsList'),

    tabLibPieces: $('tabLibPieces'),
    tabLibEquip: $('tabLibEquip'),
    libPiecesView: $('libPiecesView'),
    libEquipView: $('libEquipView'),
    inputPieceSearch: $('inputPieceSearch'),
    btnFilterAll: $('btnFilterAll'),
    btnFilterFav: $('btnFilterFav'),
    selectTraitFilter: $('selectTraitFilter'),
    btnToggleBanBox: $('btnToggleBanBox'),
    banCountText: $('banCountText'),
    btnEnableAllTraits: $('btnEnableAllTraits'),
    btnDisableAllTraits: $('btnDisableAllTraits'),
    traitBanList: $('traitBanList'),
    pieceLibrary: $('pieceLibrary'),
    equipLibrary: $('equipLibrary'),

    tabSavedFormations: $('tabSavedFormations'),
    tabQuickBoards: $('tabQuickBoards'),
    savedFormationsList: $('savedFormationsList'),
    quickBoardsList: $('quickBoardsList'),

    stageBoardView: $('stageBoardView'),
    stageRangeView: $('stageRangeView'),
    stageEquipView: $('stageEquipView'),
    stageModeBadge: $('stageModeBadge'),
    boardMetaText: $('boardMetaText'),
    btnCap8: $('btnCap8'),
    btnCap9: $('btnCap9'),
    btnNextMap: $('btnNextMap'),
    btnToggleAllStage: $('btnToggleAllStage'),
    btnToggleRefMap: $('btnToggleRefMap'),
    btnResetView: $('btnResetView'),
    btnClearPieces: $('btnClearPieces'),
    trashDropZone: $('trashDropZone'),
    topStageDock: $('topStageDock'),
    btnToggleTopBar: $('btnToggleTopBar'),
    boardViewport: $('boardViewport'),
    boardTransformWrap: $('boardTransformWrap'),
    boardGrid: $('boardGrid'),
    boardLinkOverlay: $('boardLinkOverlay'),

    refPipWindow: $('refPipWindow'),
    refPipHeader: $('refPipHeader'),
    refPipOpacity: $('refPipOpacity'),
    btnImportRefImg: $('btnImportRefImg'),
    btnCloseRefPip: $('btnCloseRefPip'),
    refPipImg: $('refPipImg'),
    refPipEmpty: $('refPipEmpty'),
    fileRefImgInput: $('fileRefImgInput'),

    rangeEditorMeta: $('rangeEditorMeta'),
    btnRangeUploadPieceImg: $('btnRangeUploadPieceImg'),
    btnRangeResetPieceImg: $('btnRangeResetPieceImg'),
    rangePresetTabs: $('rangePresetTabs'),
    btnAddRangePreset: $('btnAddRangePreset'),
    btnRenameRangePreset: $('btnRenameRangePreset'),
    btnDeleteRangePreset: $('btnDeleteRangePreset'),
    rangeTemplateBtns: $('rangeTemplateBtns'),
    btnClearRangeGrid: $('btnClearRangeGrid'),
    rangeEditorGrid: $('rangeEditorGrid'),

    btnAddCustomEquip: $('btnAddCustomEquip'),
    equipEditorGrid: $('equipEditorGrid'),

    synergyActiveList: $('synergyActiveList'),
    chkPhaseObtain: $('chkPhaseObtain'),
    chkPhasePrepStart: $('chkPhasePrepStart'),
    chkPhaseBattle: $('chkPhaseBattle'),
    chkPhasePrepEnd: $('chkPhasePrepEnd'),
    synergyInactiveWrap: $('synergyInactiveWrap'),
    btnToggleInactiveSynergies: $('btnToggleInactiveSynergies'),
    inactiveSynergyLabel: $('inactiveSynergyLabel'),
    inactiveSynergyArrow: $('inactiveSynergyArrow'),
    synergyInactiveList: $('synergyInactiveList'),

    inspectorEmpty: $('inspectorEmpty'),
    inspectorBody: $('inspectorBody'),
    inspPieceName: $('inspPieceName'),
    inspPiecePos: $('inspPiecePos'),
    btnStage1: $('btnStage1'),
    btnStage2: $('btnStage2'),
    inspTraits: $('inspTraits'),
    inspBanWarning: $('inspBanWarning'),
    btnRemovePiece: $('btnRemovePiece'),
    btnUploadPieceImg: $('btnUploadPieceImg'),
    btnResetPieceImg: $('btnResetPieceImg'),
    selectPieceRangePreset: $('selectPieceRangePreset'),
    selectWeapon: $('selectWeapon'),
    selectTransferItem: $('selectTransferItem'),
    transferStatus: $('transferStatus'),
    inspTraitBox: $('inspTraitBox'),
    inspTraitLabel: $('inspTraitLabel'),
    inspTraitText: $('inspTraitText'),
    triggerControlWrap: $('triggerControlWrap'),
    inputTriggerRange: $('inputTriggerRange'),
    triggerCountLabel: $('triggerCountLabel'),
    toast: $('toast')
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2400);
  }

  function cellKey(r, c) { return `${r},${c}`; }
  function getPieceDef(pieceId) { return CFG.pieces.find((p) => p.id === pieceId); }
  function getEquipDef(equipId) { return state.equipmentList.find((e) => e.id === equipId); }
  function getDirDef(dirId) { return CFG.directions.find((d) => d.id === dirId) || CFG.directions[1]; }
  function cloneGrid(grid) { return grid.map((row) => [...row]); }

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast('本地存储空间不足，保存失败');
    }
  }

  // 图片获取
  function getPieceImage(pieceId) {
    return state.customImages[`piece:${pieceId}`] || getPieceDef(pieceId)?.image || '';
  }

  function getEquipImage(equipId) {
    if (!equipId) return '';
    return state.customImages[`equip:${equipId}`] || getEquipDef(equipId)?.image || '';
  }

  function compressImageFile(file, callback) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        callback(canvas.toDataURL('image/webp', 0.82));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // 获取某棋子的所有攻击范围预设
  function getPieceRanges(pieceId) {
    if (state.customPieceRanges[pieceId] && state.customPieceRanges[pieceId].length > 0) {
      return state.customPieceRanges[pieceId];
    }
    const def = getPieceDef(pieceId);
    if (def && def.ranges && def.ranges.length > 0) {
      return JSON.parse(JSON.stringify(def.ranges));
    }
    return [{ id: 'default', name: '默认范围', cells: [[0, 0], [0, 1]] }];
  }

  function ensureEditablePieceRanges(pieceId) {
    if (!state.customPieceRanges[pieceId] || state.customPieceRanges[pieceId].length === 0) {
      state.customPieceRanges[pieceId] = getPieceRanges(pieceId);
    }
    return state.customPieceRanges[pieceId];
  }

  // 将“朝右”基准相对坐标 [dr, dc] 按 4 方向旋转
  function rotateOffset(dr, dc, dir) {
    if (dir === 'right') return [dr, dc];
    if (dir === 'down') return [dc, -dr];
    if (dir === 'left') return [-dr, -dc];
    if (dir === 'up') return [-dc, dr];
    return [dr, dc];
  }

  // 计算某个棋子在 (r, c) 处的绝对攻击范围格子集合
  function getAttackCellsForPlacement(r, c, pieceId, dir, rangeId) {
    const ranges = getPieceRanges(pieceId);
    const preset = ranges.find((x) => x.id === rangeId) || ranges[0];
    const set = new Set();
    if (!preset) return set;
    preset.cells.forEach(([dr, dc]) => {
      const [rr, cc] = rotateOffset(dr, dc, dir);
      const nr = r + rr;
      const nc = c + cc;
      if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) {
        set.add(cellKey(nr, nc));
      }
    });
    return set;
  }

  // 评估棋子属性与转职（武器栏 + 道具栏组合触发）
  function evaluatePieceTraits(placed) {
    const def = getPieceDef(placed.pieceId);
    if (!def) return { innate: [], extra: null, all: [], status: 'none', message: '' };

    const innate = [...def.traits];
    const weapon = placed.weaponId ? getEquipDef(placed.weaponId) : null;
    const item = placed.itemId ? getEquipDef(placed.itemId) : null;

    const isTransferWeapon = weapon && weapon.role === 'weapon' && weapon.targetTrait;
    const isTransferItem = item && item.role === 'transferItem';

    if (!weapon && !item) {
      return {
        innate, extra: null, all: innate, status: 'idle',
        message: '同时装备“转职武器”和“转职道具”即可触发转职。'
      };
    }

    if (isTransferWeapon && !isTransferItem) {
      return {
        innate, extra: null, all: innate, status: 'warn',
        message: `已装备 ${weapon.name}，还需在道具栏装备“转职道具”才能触发转职。`
      };
    }

    if (!isTransferWeapon && isTransferItem) {
      return {
        innate, extra: null, all: innate, status: 'warn',
        message: `已装备 ${item.name}，请在武器栏选择一把“转职武器”。`
      };
    }

    if (isTransferWeapon && isTransferItem) {
      if (innate.includes(weapon.targetTrait)) {
        const traitName = CFG.traits[weapon.targetTrait]?.name || weapon.targetTrait;
        return {
          innate, extra: null, all: innate, status: 'warn',
          message: `未生效：该棋子已自带「${traitName}」，不能重复获得。`
        };
      }
      const traitName = CFG.traits[weapon.targetTrait]?.name || weapon.targetTrait;
      return {
        innate, extra: weapon.targetTrait, all: [...innate, weapon.targetTrait], status: 'ok',
        message: `转职生效！额外获得「${traitName}」。`
      };
    }

    return {
      innate, extra: null, all: innate, status: 'idle',
      message: '当前装备未构成转职组合。'
    };
  }

  function getBannedTraitsOfPiece(pieceId, extraTrait = null) {
    const def = getPieceDef(pieceId);
    if (!def) return [];
    const traits = extraTrait ? [...def.traits, extraTrait] : def.traits;
    return traits.filter((tId) => state.bannedTraits.includes(tId));
  }

  function getTraitTiers(traitId) {
    if (state.customTiers[traitId] && state.customTiers[traitId].length > 0) {
      return state.customTiers[traitId];
    }
    return CFG.traits[traitId]?.tiers || [{ level: 1, count: 3, label: '基础' }, { level: 2, count: 5, label: '加强' }];
  }

  // 格式化特质文本：按 1/2 阶段直接显示当前阶段数字
  function formatTraitText(text, stage) {
    if (!text) return '';
    const idx = stage === 2 ? 1 : 0;
    return text.replace(/(\d+)\\(\d+)/g, (_, a, b) => (idx === 1 ? b : a));
  }

  // 相对方向坐标偏移（面向 dir 时，前 step 格）
  function stepInDir(r, c, dir, step) {
    if (dir === 'up') return [r - step, c];
    if (dir === 'down') return [r + step, c];
    if (dir === 'left') return [r, c - step];
    return [r, c + step]; // right
  }

  function inBounds(r, c) {
    return r >= 0 && r < state.rows && c >= 0 && c < state.cols;
  }

  // 获取某格棋子的指向目标与周围影响区（用于连线可视化 & 计算）
  function getPieceSpatialInfo(key) {
    const placed = state.placedPieces[key];
    if (!placed) return { links: [], zoneCells: [] };
    const def = getPieceDef(placed.pieceId);
    const rule = def?.stackRule;
    if (!rule) return { links: [], zoneCells: [] };

    const [r, c] = key.split(',').map(Number);
    const stage = placed.stage === 2 ? 2 : 1;
    const links = [];
    const zoneCells = [];

    const addLink = (tr, tc, label, checkFn) => {
      if (!inBounds(tr, tc)) return;
      const tk = cellKey(tr, tc);
      const targetPlaced = state.placedPieces[tk];
      const active = Boolean(targetPlaced) && (checkFn ? checkFn(targetPlaced) : true);
      links.push({ fromKey: key, toKey: tk, active, label });
    };

    if (rule.spatial === 'front1' || rule.spatial === 'self_and_front1') {
      const [tr, tc] = stepInDir(r, c, placed.dir, 1);
      addLink(tr, tc, '身前1格', (tp) => {
        if (rule.action === 'copy_prep_end') {
          const td = getPieceDef(tp.pieceId);
          return td?.stackRule?.timing === 'prep_end';
        }
        if (rule.filterTraits) {
          const ev = evaluatePieceTraits(tp);
          return ev.all.some((t) => rule.filterTraits.includes(t));
        }
        return true;
      });
    } else if (rule.spatial === 'front1_2') {
      const steps = stage === 2 ? [1, 2] : [1];
      steps.forEach((s) => {
        const [tr, tc] = stepInDir(r, c, placed.dir, s);
        addLink(tr, tc, `身前${s}格`, (tp) => {
          const td = getPieceDef(tp.pieceId);
          return td?.stackRule?.timing === 'obtain';
        });
      });
    } else if (rule.spatial === 'self_and_back1') {
      const [tr, tc] = stepInDir(r, c, placed.dir, -1);
      addLink(tr, tc, '身后1格');
    }

    const zoneType = rule.zone || (rule.spatial === 'around8' ? 'around8' : rule.spatial === 'around4' ? 'around4' : null);
    if (zoneType === 'around4') {
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
        if (inBounds(r + dr, c + dc)) zoneCells.push(cellKey(r + dr, c + dc));
      });
    } else if (zoneType === 'around8') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          if (inBounds(r + dr, c + dc)) zoneCells.push(cellKey(r + dr, c + dc));
        }
      }
    }

    return { links, zoneCells };
  }

  // 计算四时期叠层（返回每个盟约的 { obtain, prep_start, battle, prep_end, total, details } + 每个棋子的最终触发上限信息）
  function calculateStacks(activeTraitIdsSet) {
    const byTrait = {};
    Object.keys(CFG.traits).forEach((tId) => {
      byTrait[tId] = { obtain: 0, prep_start: 0, battle: 0, prep_end: 0, details: [] };
    });

    const addStack = (traitId, phase, amount, sourceText, requireActive = true) => {
      if (!amount || amount <= 0 || !byTrait[traitId]) return;
      if (requireActive && !activeTraitIdsSet.has(traitId)) return;
      byTrait[traitId][phase] += amount;
      byTrait[traitId].details.push({ phase, amount, source: sourceText });
    };

    const entries = Object.entries(state.placedPieces);

    // 1. 先收集全局/空间战斗期增益（Mon3tr, 凛御银灰, 薇薇安娜, 华法琳, 阿米娅）
    const capPctBonus = {}; // cellKey -> percent
    const capFlatBonus = {}; // cellKey -> flat
    const amiyaBonus = {}; // cellKey -> extra per trigger
    const warfarinGrant = {}; // cellKey -> { perTrigger, cap, source }

    entries.forEach(([k, p]) => {
      const def = getPieceDef(p.pieceId);
      const rule = def?.stackRule;
      if (!rule) return;
      const st = p.stage === 2 ? 1 : 0;
      const [r, c] = k.split(',').map(Number);

      if (rule.action === 'cap_percent' && rule.spatial === 'around8') {
        const pct = rule.values[st];
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const tk = cellKey(r + dr, c + dc);
            if (state.placedPieces[tk]) capPctBonus[tk] = (capPctBonus[tk] || 0) + pct;
          }
        }
      } else if (rule.action === 'cap_percent' && rule.spatial === 'self_and_front1') {
        const pct = rule.values[st];
        const [fr, fc] = stepInDir(r, c, p.dir, 1);
        [k, cellKey(fr, fc)].forEach((tk) => {
          const tp = state.placedPieces[tk];
          if (!tp) return;
          const ev = evaluatePieceTraits(tp);
          if (!rule.filterTraits || ev.all.some((t) => rule.filterTraits.includes(t))) {
            capPctBonus[tk] = (capPctBonus[tk] || 0) + pct;
          }
        });
      } else if (rule.action === 'cap_flat' && rule.spatial === 'board_same_trait') {
        const flat = rule.values[st];
        const myTraits = evaluatePieceTraits(p).all;
        entries.forEach(([tk, tp]) => {
          if (tk === k) return;
          const ev = evaluatePieceTraits(tp);
          if (ev.all.some((t) => myTraits.includes(t))) {
            capFlatBonus[tk] = (capFlatBonus[tk] || 0) + flat;
          }
        });
      } else if (rule.action === 'bonus_per_trigger' && rule.spatial === 'front1') {
        const [fr, fc] = stepInDir(r, c, p.dir, 1);
        const tk = cellKey(fr, fc);
        if (state.placedPieces[tk]) amiyaBonus[tk] = (amiyaBonus[tk] || 0) + rule.values[st];
      } else if (rule.action === 'grant_skill_stack' && rule.spatial === 'front1') {
        const [fr, fc] = stepInDir(r, c, p.dir, 1);
        const tk = cellKey(fr, fc);
        if (state.placedPieces[tk]) {
          warfarinGrant[tk] = { perTrigger: rule.perTrigger[st], cap: rule.cap[st], source: def.name };
        }
      }
    });

    // 记录每个棋子的触发次数上限信息（供底部滑块使用）
    const pieceTriggerMeta = {};

    // 辅助：执行一次“获得时”效果
    const runObtainRule = (targetKey, phase, labelPrefix) => {
      const tp = state.placedPieces[targetKey];
      if (!tp) return;
      const tdef = getPieceDef(tp.pieceId);
      const trule = tdef?.stackRule;
      if (!trule || trule.timing !== 'obtain') return;
      const tst = tp.stage === 2 ? 1 : 0;
      const src = `${labelPrefix}${tdef.name}`;
      if (trule.action === 'obtain_grants') {
        trule.grants.forEach((g) => {
          const v = g.values[tst];
          g.traits.forEach((tid) => addStack(tid, phase, v, src, false));
        });
      } else if (trule.action === 'obtain_self_traits') {
        const v = trule.values[tst];
        evaluatePieceTraits(tp).all.forEach((tid) => addStack(tid, phase, v, src, false));
      }
    };

    // 辅助：执行一次“休整期结束时”效果（支持塞雷娅按自身阶段复制）
    const runPrepEndRule = (ownerKey, ruleDef, stageIdx, srcName) => {
      const owner = state.placedPieces[ownerKey];
      if (!owner || !ruleDef) return;
      const [r, c] = ownerKey.split(',').map(Number);

      if (ruleDef.action === 'add_active_traits') {
        const val = ruleDef.values[stageIdx];
        const targets = [ownerKey];
        if (ruleDef.spatial === 'self_and_front1') {
          const [fr, fc] = stepInDir(r, c, owner.dir, 1);
          if (state.placedPieces[cellKey(fr, fc)]) targets.push(cellKey(fr, fc));
        }
        targets.forEach((tk) => {
          const tp = state.placedPieces[tk];
          if (!tp) return;
          evaluatePieceTraits(tp).all.forEach((tid) => addStack(tid, 'prep_end', val, srcName, true));
        });
      } else if (ruleDef.action === 'add_fixed_traits') {
        const val = ruleDef.values[stageIdx];
        ruleDef.targetTraits.forEach((tid) => addStack(tid, 'prep_end', val, srcName, true));
      } else if (ruleDef.action === 'add_per_count') {
        let cnt = 0;
        if (ruleDef.spatial === 'board_equipped') {
          cnt = entries.filter(([, ep]) => Boolean(ep.weaponId || ep.itemId)).length;
        } else if (ruleDef.spatial === 'board_vic_tiers') {
          const vicId = Object.values(CFG.traits).find((t) => t.name === '维多利亚')?.id;
          const lvs = new Set();
          entries.forEach(([, ep]) => {
            if (evaluatePieceTraits(ep).all.includes(vicId)) {
              const ed = getPieceDef(ep.pieceId);
              if (ed?.lv) lvs.add(ed.lv);
            }
          });
          cnt = lvs.size;
        }
        const total = cnt * ruleDef.perUnit[stageIdx];
        ruleDef.targetTraits.forEach((tid) => addStack(tid, 'prep_end', total, `${srcName}(×${cnt})`, true));
      }
    };

    // 2. 遍历场上所有棋子计算四时期叠层
    entries.forEach(([k, p]) => {
      const def = getPieceDef(p.pieceId);
      const rule = def?.stackRule;
      const st = p.stage === 2 ? 1 : 0;
      const [r, c] = k.split(',').map(Number);

      // 获得时
      if (rule && rule.timing === 'obtain') {
        runObtainRule(k, 'obtain', '');
      }

      // 进入休整期
      if (rule && rule.timing === 'prep_start') {
        if (rule.action === 'trigger_obtain' && rule.spatial === 'front1_2') {
          const steps = p.stage === 2 ? [1, 2] : [1];
          steps.forEach((s) => {
            const [fr, fc] = stepInDir(r, c, p.dir, s);
            runObtainRule(cellKey(fr, fc), 'prep_start', `${def.name}触发`);
          });
        } else if (rule.action === 'add_active_traits') {
          const val = rule.values[st];
          const targets = [k];
          if (rule.spatial === 'self_and_front1') {
            const [fr, fc] = stepInDir(r, c, p.dir, 1);
            if (state.placedPieces[cellKey(fr, fc)]) targets.push(cellKey(fr, fc));
          } else if (rule.spatial === 'self_and_back1') {
            const [br, bc] = stepInDir(r, c, p.dir, -1);
            if (state.placedPieces[cellKey(br, bc)]) targets.push(cellKey(br, bc));
          }
          targets.forEach((tk) => {
            const tp = state.placedPieces[tk];
            if (!tp) return;
            evaluatePieceTraits(tp).all.forEach((tid) => addStack(tid, 'prep_start', val, def.name, true));
          });
        } else if (rule.action === 'add_fixed_traits') {
          const val = rule.values[st];
          rule.targetTraits.forEach((tid) => addStack(tid, 'prep_start', val, def.name, true));
        }
      }

      // 休整期结束
      if (rule && rule.timing === 'prep_end') {
        if (rule.action === 'copy_prep_end') {
          const [fr, fc] = stepInDir(r, c, p.dir, 1);
          const fk = cellKey(fr, fc);
          const fp = state.placedPieces[fk];
          const fdef = fp ? getPieceDef(fp.pieceId) : null;
          if (fdef?.stackRule?.timing === 'prep_end' && fdef.stackRule.action !== 'copy_prep_end') {
            runPrepEndRule(k, fdef.stackRule, st, `${def.name}(复制${fdef.name})`);
          }
        } else if (rule.action === 'trigger_fixed_traits' || rule.action === 'trigger_active_traits') {
          const per = rule.perTrigger[st];
          const cap = rule.cap[st];
          const maxTr = Math.max(1, Math.ceil(cap / per));
          const usedTr = p.triggerCount == null ? maxTr : Math.min(maxTr, Math.max(0, p.triggerCount));
          pieceTriggerMeta[k] = { maxTriggers: maxTr, usedTriggers: usedTr, perTrigger: per, finalCap: cap };
          const total = Math.min(usedTr * per, cap);
          const tids = rule.action === 'trigger_fixed_traits' ? rule.targetTraits : evaluatePieceTraits(p).all;
          tids.forEach((tid) => addStack(tid, 'prep_end', total, `${def.name}(${usedTr}次)`, true));
        } else {
          runPrepEndRule(k, rule, st, def.name);
        }
      }

      // 战斗中（含可调触发次数 + 上限加成 + 阿米娅加成 + 华法琳赋予）
      const hasOwnBattleTrigger = rule && rule.timing === 'battle' && (rule.action === 'trigger_fixed_traits' || rule.action === 'trigger_active_traits');
      const wf = warfarinGrant[k];

      if (hasOwnBattleTrigger || wf) {
        const per = hasOwnBattleTrigger ? rule.perTrigger[st] : wf.perTrigger;
        const baseCap = hasOwnBattleTrigger ? rule.cap[st] : wf.cap;
        const pct = capPctBonus[k] || 0;
        const flat = capFlatBonus[k] || 0;
        const finalCap = Math.floor(baseCap * (1 + pct / 100)) + flat;
        const maxTr = Math.max(1, Math.ceil(finalCap / per));
        const usedTr = p.triggerCount == null ? maxTr : Math.min(maxTr, Math.max(0, p.triggerCount));
        pieceTriggerMeta[k] = { maxTriggers: maxTr, usedTriggers: usedTr, perTrigger: per, finalCap };

        const baseStacks = Math.min(usedTr * per, finalCap);
        const extraAmiya = usedTr * (amiyaBonus[k] || 0);
        const total = baseStacks + extraAmiya;
        const srcLabel = `${def.name}${!hasOwnBattleTrigger && wf ? `(${wf.source}赋予)` : ''}(${usedTr}次${extraAmiya ? `+阿米娅${extraAmiya}` : ''})`;

        if (hasOwnBattleTrigger && rule.action === 'trigger_fixed_traits') {
          rule.targetTraits.forEach((tid) => addStack(tid, 'battle', total, srcLabel, true));
        } else {
          const targets = [k];
          if (hasOwnBattleTrigger && rule.spatial === 'self_and_back1') {
            const [br, bc] = stepInDir(r, c, p.dir, -1);
            if (state.placedPieces[cellKey(br, bc)]) targets.push(cellKey(br, bc));
          }
          targets.forEach((tk) => {
            const tp = state.placedPieces[tk];
            if (!tp) return;
            evaluatePieceTraits(tp).all.forEach((tid) => addStack(tid, 'battle', total, srcLabel, true));
          });
        }
      }
    });

    return { byTrait, pieceTriggerMeta };
  }

  // 计算全局盟约（同名棋子只计 1 次）+ 附带四时期叠层统计
  function calculateSynergies() {
    const traitPieceSets = {};
    Object.keys(CFG.traits).forEach((tId) => { traitPieceSets[tId] = new Set(); });

    Object.values(state.placedPieces).forEach((placed) => {
      const { all } = evaluatePieceTraits(placed);
      all.forEach((tId) => {
        if (traitPieceSets[tId]) traitPieceSets[tId].add(placed.pieceId);
      });
    });

    const activeSet = new Set();
    const results = Object.values(CFG.traits).map((trait) => {
      const count = traitPieceSets[trait.id].size;
      const tiers = getTraitTiers(trait.id);
      let activeTier = null;
      for (const tier of tiers) {
        if (count >= tier.count) activeTier = tier;
      }
      if (activeTier) activeSet.add(trait.id);
      return { trait, tiers, count, activeTier, level: activeTier ? activeTier.level : 0 };
    });

    const stackData = calculateStacks(activeSet);
    state.lastPieceTriggerMeta = stackData.pieceTriggerMeta;

    results.forEach((res) => {
      res.stacks = stackData.byTrait[res.trait.id];
    });

    results.sort((a, b) => {
      if (b.level !== a.level) return b.level - a.level;
      if (b.count !== a.count) return b.count - a.count;
      return a.trait.id.localeCompare(b.trait.id);
    });

    return results;
  }

  // 棋盘操作
  function updateRefPipImage(src) {
    state.currentRefImage = src || '';
    if (state.currentRefImage) {
      el.refPipImg.src = state.currentRefImage;
      el.refPipImg.classList.remove('hidden');
      el.refPipEmpty.classList.add('hidden');
    } else {
      el.refPipImg.removeAttribute('src');
      el.refPipImg.classList.add('hidden');
      el.refPipEmpty.classList.remove('hidden');
    }
  }

  function applyBoardTemplate(tpl, clearPieces = false) {
    state.rows = tpl.rows;
    state.cols = tpl.cols;
    state.grid = cloneGrid(tpl.grid);
    el.inputRows.value = state.rows;
    el.inputCols.value = state.cols;
    updateRefPipImage(tpl.refImage || '');
    const foundIdx = CFG.boardTemplates.findIndex((t) => t.id === tpl.id);
    if (foundIdx >= 0) state.currentTemplateIdx = foundIdx;
    if (clearPieces) {
      state.placedPieces = {};
      state.selectedCellKey = null;
    } else {
      pruneInvalidPieces();
    }
    renderAll();
  }

  function resizeBoard(newRows, newCols) {
    const rows = Math.max(2, Math.min(12, Number(newRows) || 6));
    const cols = Math.max(2, Math.min(12, Number(newCols) || 6));
    const nextGrid = [];
    for (let r = 0; r < rows; r++) {
      const row = [];
      for (let c = 0; c < cols; c++) {
        row.push(r < state.rows && c < state.cols ? state.grid[r][c] : 1);
      }
      nextGrid.push(row);
    }
    state.rows = rows;
    state.cols = cols;
    state.grid = nextGrid;
    el.inputRows.value = rows;
    el.inputCols.value = cols;
    pruneInvalidPieces();
    renderAll();
    showToast(`棋盘已调整为 ${rows}×${cols}`);
  }

  function isDeployableTerrain(val) {
    // 1=地面, 2=高台, 5=源石, 6=加速, 7=沼泽, 8=隐匿, 9..12=方向加速(可部署)
    return val === 1 || val === 2 || (val >= 5 && val <= 12);
  }

  function canPieceDeployOnTerrain(pieceId, terrain) {
    if (!isDeployableTerrain(terrain)) return false;
    const def = getPieceDef(pieceId);
    if (terrain === 2 && def && def.deployType === 'ground') return false;
    return true;
  }

  function pruneInvalidPieces() {
    Object.keys(state.placedPieces).forEach((key) => {
      const [r, c] = key.split(',').map(Number);
      const p = state.placedPieces[key];
      if (r >= state.rows || c >= state.cols || !canPieceDeployOnTerrain(p.pieceId, state.grid[r][c])) {
        delete state.placedPieces[key];
        if (state.selectedCellKey === key) state.selectedCellKey = null;
      }
    });
  }

  function paintCell(r, c, isClick = false) {
    let val;
    if (state.brush === 'dir_deploy') {
      const cur = state.grid[r][c];
      if (isClick && cur >= 9 && cur <= 12) {
        val = 9 + ((cur - 9 + 1) % 4);
      } else {
        val = 9 + state.brushDir;
      }
    } else if (state.brush === 'dir_block') {
      const cur = state.grid[r][c];
      if (isClick && cur >= 13 && cur <= 16) {
        val = 13 + ((cur - 13 + 1) % 4);
      } else {
        val = 13 + state.brushDir;
      }
    } else {
      val = Number(state.brush);
    }

    state.grid[r][c] = val;
    if (!isDeployableTerrain(val)) {
      const k = cellKey(r, c);
      if (state.placedPieces[k]) {
        delete state.placedPieces[k];
        if (state.selectedCellKey === k) state.selectedCellKey = null;
      }
    } else {
      const k = cellKey(r, c);
      if (state.placedPieces[k] && !canPieceDeployOnTerrain(state.placedPieces[k].pieceId, val)) {
        delete state.placedPieces[k];
        if (state.selectedCellKey === k) state.selectedCellKey = null;
      }
    }
    renderBoard();
    renderSynergies();
    renderInspector();
  }

  // 4 模式切换
  function setMode(mode) {
    state.mode = mode;
    el.btnModeEdit.classList.toggle('active', mode === 'edit');
    el.btnModeDeploy.classList.toggle('active', mode === 'deploy');
    el.btnModeRange.classList.toggle('active', mode === 'range');
    el.btnModeEquip.classList.toggle('active', mode === 'equip');

    el.panelEditControls.classList.toggle('hidden', mode !== 'edit');
    el.panelDeployControls.classList.toggle('hidden', mode === 'edit');

    el.stageBoardView.classList.toggle('hidden', mode !== 'edit' && mode !== 'deploy');
    el.stageRangeView.classList.toggle('hidden', mode !== 'range');
    el.stageEquipView.classList.toggle('hidden', mode !== 'equip');

    if (mode === 'edit') {
      el.stageModeBadge.textContent = '棋盘编辑模式';
      el.stageModeBadge.className = 'badge badge-edit';
    } else if (mode === 'deploy') {
      el.stageModeBadge.textContent = '布阵模式';
      el.stageModeBadge.className = 'badge badge-deploy';
    } else if (mode === 'range') {
      setLeftLibTab('pieces');
      renderRangeEditor();
    } else if (mode === 'equip') {
      renderEquipEditor();
    }
    renderBoard();
  }

  function setLeftLibTab(tab) {
    state.leftLibTab = tab;
    el.tabLibPieces.classList.toggle('active', tab === 'pieces');
    el.tabLibEquip.classList.toggle('active', tab === 'equip');
    el.libPiecesView.classList.toggle('hidden', tab !== 'pieces');
    el.libEquipView.classList.toggle('hidden', tab !== 'equip');
  }

  // 渲染：左侧筛选与禁用
  function renderLibraryFiltersAndBans() {
    el.btnFilterAll.classList.toggle('active', state.libraryFilter === 'all');
    el.btnFilterFav.classList.toggle('active', state.libraryFilter === 'fav');
    el.btnFilterFav.textContent = `★ 收藏(${state.favoritePieceIds.length})`;

    // 下拉盟约筛选
    const curVal = (state.libraryFilter !== 'all' && state.libraryFilter !== 'fav') ? state.libraryFilter : '';
    el.selectTraitFilter.innerHTML = '<option value="">按盟约筛选...</option>';
    Object.values(CFG.traits).forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = t.name;
      el.selectTraitFilter.appendChild(opt);
    });
    el.selectTraitFilter.value = curVal;

    // 禁用区
    el.banCountText.textContent = state.bannedTraits.length;
    el.traitBanList.classList.toggle('hidden', !state.banBoxOpen);
    el.traitBanList.innerHTML = '';
    Object.values(CFG.traits).forEach((t) => {
      const isBanned = state.bannedTraits.includes(t.id);
      const chip = document.createElement('button');
      chip.className = 'ban-chip' + (isBanned ? ' banned' : '');
      chip.innerHTML = `<span>${isBanned ? '✕' : '✓'}</span><span>${t.name}</span>`;
      chip.addEventListener('click', () => {
        if (isBanned) {
          state.bannedTraits = state.bannedTraits.filter((id) => id !== t.id);
        } else {
          state.bannedTraits.push(t.id);
          checkPlacedBannedNotice([t.id]);
        }
        saveStorage(STORAGE_BANNED_KEY, state.bannedTraits);
        renderLibraryFiltersAndBans();
        renderPieceLibrary();
        renderBoard();
        renderInspector();
      });
      el.traitBanList.appendChild(chip);
    });
  }

  function checkPlacedBannedNotice(newlyBannedTraitIds) {
    const affectedNames = new Set();
    Object.values(state.placedPieces).forEach((placed) => {
      const evalRes = evaluatePieceTraits(placed);
      if (evalRes.all.some((tId) => newlyBannedTraitIds.includes(tId))) {
        const def = getPieceDef(placed.pieceId);
        if (def) affectedNames.add(def.name);
      }
    });
    if (affectedNames.size > 0) {
      showToast(`提示：场上已有棋子（${[...affectedNames].join('、')}）所属盟约已被禁用`);
    }
  }

  // 渲染：棋子库
  function renderPieceLibrary() {
    el.pieceLibrary.innerHTML = '';
    const kw = state.pieceSearch.trim().toLowerCase();

    const visiblePieces = CFG.pieces.filter((piece) => {
      if (state.mode !== 'range' && piece.traits.some((tId) => state.bannedTraits.includes(tId))) return false;
      if (kw && !piece.name.toLowerCase().includes(kw)) return false;
      if (state.libraryFilter === 'fav') return state.favoritePieceIds.includes(piece.id);
      if (state.libraryFilter !== 'all') return piece.traits.includes(state.libraryFilter);
      return true;
    });

    if (visiblePieces.length === 0) {
      el.pieceLibrary.innerHTML = '<div class="empty-state" style="grid-column:1/-1">没有符合条件的干员</div>';
      return;
    }

    visiblePieces.forEach((piece) => {
      const isFav = state.favoritePieceIds.includes(piece.id);
      const imgUrl = getPieceImage(piece.id);
      const isSelected = state.mode === 'range'
        ? state.rangeEditorPieceId === piece.id
        : state.selectedLibraryPieceId === piece.id;

      const card = document.createElement('div');
      card.className = 'piece-card' + (isSelected ? ' selected' : '');
      card.draggable = state.mode === 'deploy';
      if (piece.trait) {
        card.title = `${piece.name} [${piece.trait.label}]：${piece.trait.text}`;
      }

      const traitsHtml = piece.traits
        .map((tId) => {
          const t = CFG.traits[tId];
          return `<span class="trait-pill" style="color:${t.color};background:${t.bg}">${t.name}</span>`;
        })
        .join('');

      card.innerHTML = `
        <div class="piece-card-thumb">
          ${imgUrl ? `<img src="${imgUrl}" alt="${piece.name}" />` : piece.name.slice(-1)}
        </div>
        <div class="piece-card-body">
          <div class="piece-card-name">${piece.name}</div>
          <div class="trait-tags">${traitsHtml}</div>
        </div>
        <button class="fav-star-btn ${isFav ? 'active' : ''}" title="${isFav ? '取消收藏' : '加入收藏'}">${isFav ? '★' : '☆'}</button>
      `;

      card.querySelector('.fav-star-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (isFav) state.favoritePieceIds = state.favoritePieceIds.filter((id) => id !== piece.id);
        else state.favoritePieceIds.push(piece.id);
        saveStorage(STORAGE_FAVS_KEY, state.favoritePieceIds);
        renderLibraryFiltersAndBans();
        renderPieceLibrary();
      });

      card.addEventListener('click', () => {
        if (state.mode === 'range') {
          state.rangeEditorPieceId = piece.id;
          const ranges = getPieceRanges(piece.id);
          state.rangeEditorPresetId = ranges[0]?.id || 'default';
          renderPieceLibrary();
          renderRangeEditor();
        } else {
          state.selectedLibraryPieceId = piece.id;
          state.selectedCellKey = null;
          renderPieceLibrary();
          renderBoard();
          renderInspector();
        }
      });

      card.addEventListener('dragstart', (e) => {
        if (state.mode !== 'deploy') return;
        state.dragPayload = { type: 'library', pieceId: piece.id };
        state.selectedLibraryPieceId = piece.id;
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', piece.id);
      });

      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        state.dragPayload = null;
        state.dragHoverCellKey = null;
        renderBoard();
      });

      el.pieceLibrary.appendChild(card);
    });
  }

  // 渲染：左侧装备库（可拖拽到场上棋子）
  function renderEquipLibrary() {
    el.equipLibrary.innerHTML = '';
    state.equipmentList.forEach((eq) => {
      const imgUrl = getEquipImage(eq.id);
      const roleLabel = eq.role === 'transferItem'
        ? '转职道具'
        : eq.role === 'weapon'
          ? (CFG.traits[eq.targetTrait]?.name || '转职武器')
          : '普通装备';

      const card = document.createElement('div');
      card.className = 'equip-lib-card';
      card.draggable = true;
      card.title = `${eq.name}（${roleLabel}）— 拖到棋盘上的棋子即可穿戴`;
      card.innerHTML = `
        <img src="${imgUrl}" alt="${eq.name}" />
        <div class="equip-lib-name">${eq.name}</div>
        <span class="equip-lib-tag role-${eq.role}">${roleLabel}</span>
      `;

      card.addEventListener('dragstart', (e) => {
        state.dragPayload = { type: 'equip', equipId: eq.id };
        e.dataTransfer.effectAllowed = 'copy';
        e.dataTransfer.setData('text/plain', eq.id);
      });

      card.addEventListener('dragend', () => {
        state.dragPayload = null;
        state.dragHoverCellKey = null;
        clearDragOverHighlights();
      });

      el.equipLibrary.appendChild(card);
    });
  }

  // 渲染：棋盘（含攻击范围高亮：选中棋子 / 全场覆盖 / 拖拽实时预览）
  function renderBoard() {
    el.boardGrid.innerHTML = '';
    el.boardGrid.className = `board-grid mode-${state.mode}`;
    el.boardGrid.style.gridTemplateColumns = `repeat(${state.cols}, 98px)`;

    const hlTrait = state.hoveredTraitId ? CFG.traits[state.hoveredTraitId] : null;

    // 1. 计算攻击范围集合
    const selectedRangeCells = new Set();
    const allRangeCells = new Set();
    const previewRangeCells = new Set();

    if (state.mode === 'deploy') {
      if (state.showAllRanges) {
        Object.entries(state.placedPieces).forEach(([k, p]) => {
          const [pr, pc] = k.split(',').map(Number);
          getAttackCellsForPlacement(pr, pc, p.pieceId, p.dir, p.rangeId).forEach((ak) => allRangeCells.add(ak));
        });
      }

      if (state.selectedCellKey && state.placedPieces[state.selectedCellKey]) {
        const [sr, sc] = state.selectedCellKey.split(',').map(Number);
        const sp = state.placedPieces[state.selectedCellKey];
        getAttackCellsForPlacement(sr, sc, sp.pieceId, sp.dir, sp.rangeId).forEach((ak) => selectedRangeCells.add(ak));
      }

      if (state.dragHoverCellKey && state.dragPayload && state.dragPayload.type !== 'equip') {
        const [hr, hc] = state.dragHoverCellKey.split(',').map(Number);
        if (state.dragPayload.type === 'library') {
          getAttackCellsForPlacement(hr, hc, state.dragPayload.pieceId, 'right', 'default').forEach((ak) => previewRangeCells.add(ak));
        } else if (state.dragPayload.type === 'board' && state.placedPieces[state.dragPayload.fromKey]) {
          const mp = state.placedPieces[state.dragPayload.fromKey];
          getAttackCellsForPlacement(hr, hc, mp.pieceId, mp.dir, mp.rangeId).forEach((ak) => previewRangeCells.add(ak));
        }
      }
    }

    let enabledCount = 0;

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const terrain = state.grid[r][c];
        const isEnabled = isDeployableTerrain(terrain);
        if (isEnabled) enabledCount++;
        const key = cellKey(r, c);
        const placed = state.placedPieces[key];

        const terrainCls = terrain === 1 ? 'terrain-ground'
          : terrain === 2 ? 'terrain-high'
          : terrain === 3 ? 'terrain-blue'
          : terrain === 4 ? 'terrain-red'
          : terrain === 5 ? 'terrain-originium'
          : terrain === 6 ? 'terrain-speed'
          : terrain === 7 ? 'terrain-swamp'
          : terrain === 8 ? 'terrain-stealth'
          : (terrain >= 9 && terrain <= 12) ? 'terrain-dir-deploy'
          : (terrain >= 13 && terrain <= 16) ? 'terrain-dir-block'
          : 'disabled';

        const cell = document.createElement('div');
        cell.className = `board-cell ${isEnabled ? 'enabled' : 'disabled'} ${terrainCls}`;
        if (state.selectedCellKey === key) cell.classList.add('selected');
        if (allRangeCells.has(key)) cell.classList.add('range-all');
        if (selectedRangeCells.has(key)) cell.classList.add('range-selected');
        if (previewRangeCells.has(key)) cell.classList.add('range-preview');
        if (state.dragHoverCellKey === key) cell.classList.add('drag-over');

        const coord = document.createElement('span');
        coord.className = 'cell-coord';
        coord.textContent = `${r + 1},${c + 1}`;
        cell.appendChild(coord);

        if (!placed) {
          const dirArrows = ['→', '↓', '←', '↑'];
          if (terrain === 2) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-high';
            b.textContent = '高台';
            cell.appendChild(b);
          } else if (terrain === 3) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-blue';
            b.textContent = '蓝门';
            cell.appendChild(b);
          } else if (terrain === 4) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-red';
            b.textContent = '红门';
            cell.appendChild(b);
          } else if (terrain === 5) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-special is-originium';
            b.textContent = '源石';
            cell.appendChild(b);
          } else if (terrain === 6) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-special is-speed';
            b.textContent = '加速';
            cell.appendChild(b);
          } else if (terrain === 7) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-special is-swamp';
            b.textContent = '沼泽';
            cell.appendChild(b);
          } else if (terrain === 8) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-special is-stealth';
            b.textContent = '隐匿';
            cell.appendChild(b);
          } else if (terrain >= 9 && terrain <= 12) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-dir-arrow';
            b.textContent = dirArrows[terrain - 9];
            cell.appendChild(b);
          } else if (terrain >= 13 && terrain <= 16) {
            const b = document.createElement('span');
            b.className = 'terrain-badge is-dir-arrow';
            b.textContent = dirArrows[terrain - 13];
            cell.appendChild(b);
          }
        }

        if (placed && isEnabled) {
          const def = getPieceDef(placed.pieceId);
          const dirDef = getDirDef(placed.dir);
          const evalRes = evaluatePieceTraits(placed);
          const bannedList = getBannedTraitsOfPiece(placed.pieceId, evalRes.extra);
          const pieceImg = getPieceImage(placed.pieceId);
          const weaponDef = placed.weaponId ? getEquipDef(placed.weaponId) : null;
          const itemDef = placed.itemId ? getEquipDef(placed.itemId) : null;
          const weaponImg = getEquipImage(placed.weaponId);
          const itemImg = getEquipImage(placed.itemId);

          if (hlTrait) {
            if (evalRes.all.includes(hlTrait.id)) {
              cell.classList.add('synergy-highlight');
              cell.style.setProperty('--hl-color', hlTrait.color);
            } else {
              cell.classList.add('synergy-dim');
            }
          }

          const token = document.createElement('div');
          const isStage2 = placed.stage === 2;
          token.className = 'piece-token' + (bannedList.length > 0 ? ' has-banned' : '') + (isStage2 ? ' stage-2' : '');
          const traitNames = evalRes.all.map((id) => CFG.traits[id]?.name || id).join(' / ');
          const skillTip = def?.trait ? `\n[${def.trait.label}] ${formatTraitText(def.trait.text, isStage2 ? 2 : 1)}` : '';
          token.title = `${def ? def.name : placed.pieceId} (${isStage2 ? '2阶' : '1阶'})｜盟约：${traitNames}${bannedList.length > 0 ? '（含已禁用盟约）' : ''}${skillTip}`;

          if (state.mode === 'deploy') {
            token.draggable = true;
            token.addEventListener('mouseenter', () => {
              state.hoveredCellKey = key;
              renderLinkOverlay();
            });
            token.addEventListener('mouseleave', () => {
              if (state.hoveredCellKey === key) {
                state.hoveredCellKey = null;
                renderLinkOverlay();
              }
            });
            token.addEventListener('dragstart', (e) => {
              state.dragPayload = { type: 'board', fromKey: key };
              state.selectedCellKey = key;
              token.classList.add('dragging');
              el.trashDropZone.classList.add('trash-ready');
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', key);
            });
            token.addEventListener('dragend', () => {
              token.classList.remove('dragging');
              el.trashDropZone.classList.remove('trash-ready', 'trash-over');
              state.dragPayload = null;
              state.dragHoverCellKey = null;
              renderBoard();
            });
          }

          token.innerHTML = `
            ${bannedList.length > 0 ? '<span class="piece-ban-badge" title="该棋子所属盟约已被禁用">禁</span>' : ''}
            ${isStage2 ? '<span class="piece-stage-badge">2阶</span>' : ''}
            <div class="piece-name-col">${def ? def.name : placed.pieceId}</div>
            <div class="piece-center-col">
              ${pieceImg ? `<img class="piece-center-img" src="${pieceImg}" alt="" />` : `<span class="piece-center-placeholder">${(def?.name || '?').slice(-1)}</span>`}
              <span class="piece-dir dir-${dirDef.id}" title="朝向：${dirDef.label}">${dirDef.arrow}</span>
            </div>
            <div class="piece-equip-slot weapon-slot ${weaponDef ? 'filled-weapon' : ''}" title="${weaponDef ? weaponDef.name : '武器栏（空）'}">
              ${weaponDef ? (weaponImg ? `<img src="${weaponImg}" alt="" />` : `<span>${weaponDef.short || '武'}</span>`) : ''}
            </div>
            <div class="piece-equip-slot item-slot ${itemDef ? 'filled-item' : ''}" title="${itemDef ? itemDef.name : '道具栏（空）'}">
              ${itemDef ? (itemImg ? `<img src="${itemImg}" alt="" />` : `<span>${itemDef.short || '道'}</span>`) : ''}
            </div>
          `;
          cell.appendChild(token);
        }

        // 事件
        cell.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (state.mode === 'edit') {
            state.isPainting = true;
            paintCell(r, c, true);
          }
        });

        cell.addEventListener('click', () => {
          if (state.mode === 'deploy') handleDeployCellClick(r, c);
        });

        cell.addEventListener('mouseenter', () => {
          if (state.mode === 'edit' && state.isPainting) {
            paintCell(r, c);
          }
        });

        if (state.mode === 'deploy' && isEnabled) {
          cell.addEventListener('dragover', (e) => {
            if (!state.dragPayload) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = state.dragPayload.type === 'board' ? 'move' : 'copy';
            if (state.dragHoverCellKey !== key) {
              state.dragHoverCellKey = key;
              // 轻量更新预览高亮而不重建整个 DOM（避免中断 drag 事件）
              updateDragPreviewHighlights(r, c);
            }
          });
          cell.addEventListener('drop', (e) => {
            e.preventDefault();
            state.dragHoverCellKey = null;
            handleDropOnCell(r, c);
          });
        }

        cell.dataset.key = key;
        el.boardGrid.appendChild(cell);
      }
    }

    const pieceCount = Object.keys(state.placedPieces).length;
    const overCap = pieceCount > state.maxPieces;
    el.boardMetaText.textContent = `${state.rows}×${state.cols} · ${pieceCount}/${state.maxPieces} 人${overCap ? ' (超出上限)' : ''}`;
    el.boardMetaText.classList.toggle('over-cap', overCap);
    updateToggleAllStageBtn();
    applyBoardTransform();
    renderLinkOverlay();
  }

  function updateToggleAllStageBtn() {
    const pieces = Object.values(state.placedPieces);
    const allStage2 = pieces.length > 0 && pieces.every((p) => p.stage === 2);
    el.btnToggleAllStage.textContent = allStage2 ? '一键全切 1阶' : '一键全切 2阶';
  }

  function fitBoardToViewport() {
    const l = state.layout;
    const availW = window.innerWidth - (l.leftCollapsed ? 32 : l.leftWidth + 36) - (l.rightCollapsed ? 32 : l.rightWidth + 36);
    const availH = window.innerHeight - 54 - (l.topCollapsed ? 24 : 74) - (l.bottomCollapsed ? 24 : 110);
    const boardW = state.cols * 98 + (state.cols - 1) * 6;
    const boardH = state.rows * 84 + (state.rows - 1) * 6;
    if (boardW > 0 && boardH > 0 && availW > 120 && availH > 120) {
      const fit = Math.min(1, (availW * 0.94) / boardW, (availH * 0.94) / boardH);
      state.boardZoom = Math.max(0.55, Math.min(1.05, Number(fit.toFixed(2))));
      state.boardPanX = 0;
      state.boardPanY = 0;
      applyBoardTransform();
    }
  }

  function applyBoardTransform() {
    el.boardTransformWrap.style.transform = `translate(${state.boardPanX}px, ${state.boardPanY}px) scale(${state.boardZoom})`;
  }

  // 渲染 SVG 联动连线与周围影响区（仅选中或悬停该干员时显示）
  function renderLinkOverlay() {
    el.boardGrid.querySelectorAll('.board-cell.zone-highlight').forEach((c) => c.classList.remove('zone-highlight'));
    el.boardLinkOverlay.innerHTML = '';
    if (state.mode !== 'deploy') return;

    const focusKey = state.hoveredCellKey || state.selectedCellKey;
    if (!focusKey || !state.placedPieces[focusKey]) return;

    const { links, zoneCells } = getPieceSpatialInfo(focusKey);

    zoneCells.forEach((zk) => {
      const zEl = el.boardGrid.querySelector(`.board-cell[data-key="${zk}"]`);
      if (zEl) zEl.classList.add('zone-highlight');
    });

    if (links.length === 0) return;

    const cellW = 98, cellH = 84, gap = 6;
    const centerOf = (k) => {
      const [r, c] = k.split(',').map(Number);
      return [c * (cellW + gap) + cellW / 2, r * (cellH + gap) + cellH / 2];
    };

    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(ns, 'defs');
    defs.innerHTML = `
      <marker id="arrowActive" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
      </marker>
      <marker id="arrowIdle" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#94a3b8" />
      </marker>
    `;
    el.boardLinkOverlay.appendChild(defs);

    links.forEach((lk) => {
      const [x1, y1] = centerOf(lk.fromKey);
      const [x2, y2] = centerOf(lk.toKey);
      const line = document.createElementNS(ns, 'line');
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
      line.setAttribute('stroke', lk.active ? '#fbbf24' : '#94a3b8');
      line.setAttribute('stroke-width', lk.active ? '3.5' : '2');
      if (!lk.active) line.setAttribute('stroke-dasharray', '5,4');
      line.setAttribute('marker-end', lk.active ? 'url(#arrowActive)' : 'url(#arrowIdle)');
      el.boardLinkOverlay.appendChild(line);
    });
  }

  // 拖动经过格子时实时更新攻击范围预览（不重建 DOM，顺滑无闪烁）
  function updateDragPreviewHighlights(hr, hc) {
    const previewSet = new Set();
    if (state.dragPayload && state.dragPayload.type === 'library') {
      getAttackCellsForPlacement(hr, hc, state.dragPayload.pieceId, 'right', 'default').forEach((k) => previewSet.add(k));
    } else if (state.dragPayload && state.dragPayload.type === 'board' && state.placedPieces[state.dragPayload.fromKey]) {
      const mp = state.placedPieces[state.dragPayload.fromKey];
      getAttackCellsForPlacement(hr, hc, mp.pieceId, mp.dir, mp.rangeId).forEach((k) => previewSet.add(k));
    }
    const targetKey = cellKey(hr, hc);
    el.boardGrid.querySelectorAll('.board-cell').forEach((cellEl) => {
      const k = cellEl.dataset.key;
      cellEl.classList.toggle('drag-over', k === targetKey);
      cellEl.classList.toggle('range-preview', previewSet.has(k));
    });
  }

  function clearDragOverHighlights() {
    el.boardGrid.querySelectorAll('.board-cell').forEach((c) => {
      c.classList.remove('drag-over', 'range-preview');
    });
  }

  function handleDropOnCell(r, c) {
    if (state.mode !== 'deploy' || !isDeployableTerrain(state.grid[r][c]) || !state.dragPayload) return;
    const targetKey = cellKey(r, c);
    const payload = state.dragPayload;
    state.dragPayload = null;

    if (payload.type === 'equip') {
      const placed = state.placedPieces[targetKey];
      const eq = getEquipDef(payload.equipId);
      if (!placed || !eq) {
        showToast('请把装备拖到已放置的棋子上');
        clearDragOverHighlights();
        return;
      }
      if (eq.role === 'transferItem') {
        placed.itemId = eq.id;
      } else {
        placed.weaponId = eq.id;
      }
      state.selectedCellKey = targetKey;
      renderBoard();
      renderSynergies();
      renderInspector();
      showToast(`已为 ${getPieceDef(placed.pieceId)?.name} 装备 ${eq.name}`);
      return;
    }

    if (payload.type === 'library') {
      if (!canPieceDeployOnTerrain(payload.pieceId, state.grid[r][c])) {
        const name = getPieceDef(payload.pieceId)?.name || '该干员';
        showToast(`「${name}」是地面干员，不能部署在高台格`);
        clearDragOverHighlights();
        return;
      }
      const isReplacing = Boolean(state.placedPieces[targetKey]);
      if (!isReplacing && Object.keys(state.placedPieces).length >= state.maxPieces) {
        showToast(`已达上场人数上限（${state.maxPieces}人），可切换至 9 人模式或替换已有棋子`);
        clearDragOverHighlights();
        return;
      }
      state.placedPieces[targetKey] = {
        pieceId: payload.pieceId,
        dir: 'right',
        stage: 1,
        triggerCount: null,
        weaponId: '',
        itemId: '',
        rangeId: getPieceRanges(payload.pieceId)[0]?.id || 'default'
      };
      state.selectedCellKey = targetKey;
      renderAll();
      return;
    }

    if (payload.type === 'board') {
      const fromKey = payload.fromKey;
      if (fromKey === targetKey || !state.placedPieces[fromKey]) {
        clearDragOverHighlights();
        return;
      }
      const movingPiece = state.placedPieces[fromKey];
      const targetPiece = state.placedPieces[targetKey];
      const [fr, fc] = fromKey.split(',').map(Number);

      if (!canPieceDeployOnTerrain(movingPiece.pieceId, state.grid[r][c])) {
        const name = getPieceDef(movingPiece.pieceId)?.name || '该干员';
        showToast(`「${name}」是地面干员，不能移动到高台格`);
        clearDragOverHighlights();
        return;
      }
      if (targetPiece && !canPieceDeployOnTerrain(targetPiece.pieceId, state.grid[fr][fc])) {
        const name = getPieceDef(targetPiece.pieceId)?.name || '目标干员';
        showToast(`无法互换：「${name}」是地面干员，不能换到高台格`);
        clearDragOverHighlights();
        return;
      }

      if (targetPiece) {
        state.placedPieces[targetKey] = movingPiece;
        state.placedPieces[fromKey] = targetPiece;
      } else {
        state.placedPieces[targetKey] = movingPiece;
        delete state.placedPieces[fromKey];
      }
      state.selectedCellKey = targetKey;
      renderBoard();
      renderSynergies();
      renderInspector();
    }
  }

  function handleDeployCellClick(r, c) {
    if (!isDeployableTerrain(state.grid[r][c])) return;
    const key = cellKey(r, c);
    const existing = state.placedPieces[key];

    if (existing) {
      state.selectedCellKey = key;
      if (state.layout.bottomCollapsed && state.layout.autoExpandBottom) {
        state.layout.bottomCollapsed = false;
        saveStorage(STORAGE_LAYOUT_KEY, state.layout);
        applyLayout();
      }
      renderBoard();
      renderInspector();
      return;
    }

    if (state.selectedCellKey && state.placedPieces[state.selectedCellKey]) {
      const mp = state.placedPieces[state.selectedCellKey];
      if (!canPieceDeployOnTerrain(mp.pieceId, state.grid[r][c])) {
        const name = getPieceDef(mp.pieceId)?.name || '该干员';
        showToast(`「${name}」是地面干员，不能移动到高台格`);
        return;
      }
      state.placedPieces[key] = mp;
      delete state.placedPieces[state.selectedCellKey];
      state.selectedCellKey = key;
      renderBoard();
      renderInspector();
      return;
    }

    if (state.selectedLibraryPieceId) {
      if (!canPieceDeployOnTerrain(state.selectedLibraryPieceId, state.grid[r][c])) {
        const name = getPieceDef(state.selectedLibraryPieceId)?.name || '该干员';
        showToast(`「${name}」是地面干员，不能部署在高台格`);
        return;
      }
      if (Object.keys(state.placedPieces).length >= state.maxPieces) {
        showToast(`已达上场人数上限（${state.maxPieces}人），可点击顶部切换 9 人模式`);
        return;
      }
      const banned = getBannedTraitsOfPiece(state.selectedLibraryPieceId);
      if (banned.length > 0) {
        showToast('该棋子所属盟约已被禁用，无法从棋子库放置');
        return;
      }
      state.placedPieces[key] = {
        pieceId: state.selectedLibraryPieceId,
        dir: 'right',
        stage: 1,
        triggerCount: null,
        weaponId: '',
        itemId: '',
        rangeId: getPieceRanges(state.selectedLibraryPieceId)[0]?.id || 'default'
      };
      state.selectedCellKey = key;
      renderBoard();
      renderSynergies();
      renderInspector();
    }
  }

  // 渲染：右侧盟约状态（带透明底盟约图标）
  function renderSynergies() {
    const synergies = calculateSynergies();
    const activeGroup = synergies.filter((s) => s.count > 0);
    const inactiveGroup = synergies.filter((s) => s.count === 0);

    el.synergyActiveList.innerHTML = '';
    if (activeGroup.length === 0) {
      el.synergyActiveList.innerHTML = '<div class="empty-state">场上暂无棋子，拖入棋子后将在此实时显示盟约等级与人数</div>';
    } else {
      activeGroup.forEach((s) => el.synergyActiveList.appendChild(createSynergyCard(s)));
    }

    if (inactiveGroup.length === 0) {
      el.synergyInactiveWrap.classList.add('hidden');
    } else {
      el.synergyInactiveWrap.classList.remove('hidden');
      el.inactiveSynergyLabel.textContent = `未上场盟约 (${inactiveGroup.length})`;
      el.inactiveSynergyArrow.textContent = state.showInactiveSynergies ? '▴' : '▾';
      el.synergyInactiveList.classList.toggle('hidden', !state.showInactiveSynergies);
      el.synergyInactiveList.innerHTML = '';
      inactiveGroup.forEach((s) => el.synergyInactiveList.appendChild(createSynergyCard(s)));
    }
  }

  function createSynergyCard({ trait, tiers, count, activeTier, level, stacks }) {
    const card = document.createElement('div');
    card.className = 'synergy-card' + (activeTier ? ' active-tier' : '');
    card.style.setProperty('--trait-color', trait.color);
    card.style.setProperty('--trait-bg', trait.bg);

    const levelText = activeTier ? `Lv.${level} ${activeTier.label}` : '未激活';
    const tiersHtml = tiers
      .map((t) => `<span class="tier-step ${count >= t.count ? 'reached' : ''}">${t.count}</span>`)
      .join('<span>/</span>');

    const iconHtml = trait.icon
      ? `<img src="${trait.icon}" alt="${trait.name}" />`
      : trait.short;

    // 合并勾选时期的叠层
    let stackHtml = '';
    if (stacks) {
      const pf = state.phaseFilter;
      const mergedTotal =
        (pf.obtain ? stacks.obtain : 0) +
        (pf.prep_start ? stacks.prep_start : 0) +
        (pf.battle ? stacks.battle : 0) +
        (pf.prep_end ? stacks.prep_end : 0);

      const parts = [];
      if (stacks.obtain > 0) parts.push(`获+${stacks.obtain}`);
      if (stacks.prep_start > 0) parts.push(`入+${stacks.prep_start}`);
      if (stacks.battle > 0) parts.push(`战+${stacks.battle}`);
      if (stacks.prep_end > 0) parts.push(`结+${stacks.prep_end}`);

      if (mergedTotal > 0 || parts.length > 0) {
        const phaseNames = { obtain: '获得时', prep_start: '入休整', battle: '战斗中', prep_end: '休整末' };
        const tipLines = stacks.details.map((d) => `[${phaseNames[d.phase]}] ${d.source} +${d.amount}`);
        card.title = tipLines.length > 0 ? `叠层明细：\n${tipLines.join('\n')}` : '';
        stackHtml = `
          <div class="synergy-stack-row">
            <span class="synergy-stack-total">叠层 +${mergedTotal}</span>
            <span class="synergy-stack-parts">${parts.join(' · ')}</span>
          </div>
        `;
      }
    }

    card.innerHTML = `
      <div class="synergy-top">
        <div class="synergy-left">
          <span class="synergy-icon" style="color:${trait.color};background:${trait.bg}">${iconHtml}</span>
          <span class="synergy-name">${trait.name}</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px">
          <button class="synergy-edit-btn" title="自定义该盟约的激活人数档位">✎</button>
          <span class="synergy-level ${activeTier ? 'lit' : ''}">${levelText}</span>
        </div>
      </div>
      <div class="synergy-bottom">
        <span>人数：<strong>${count}</strong></span>
        <div class="tier-steps">档位：${tiersHtml}</div>
      </div>
      ${stackHtml}
    `;

    card.querySelector('.synergy-edit-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const curStr = tiers.map((t) => t.count).join(',');
      const input = prompt(`设置「${trait.name}」的激活档位人数（用逗号分隔，例如 2,4 或 1）：`, curStr);
      if (input === null) return;
      const nums = input
        .split(/[,，\s]+/)
        .map((s) => parseInt(s, 10))
        .filter((n) => Number.isFinite(n) && n > 0)
        .sort((a, b) => a - b);
      const uniqueNums = [...new Set(nums)];
      if (uniqueNums.length === 0) {
        showToast('请输入有效的正整数档位');
        return;
      }
      const labels = ['基础', '加强', '极强', '满级'];
      state.customTiers[trait.id] = uniqueNums.map((n, i) => ({
        level: i + 1,
        count: n,
        label: labels[i] || `${i + 1}阶`
      }));
      saveStorage(STORAGE_TIERS_KEY, state.customTiers);
      renderSynergies();
      showToast(`已更新「${trait.name}」档位为：${uniqueNums.join(' / ')}`);
    });

    card.addEventListener('mouseenter', () => {
      state.hoveredTraitId = trait.id;
      renderBoard();
    });
    card.addEventListener('mouseleave', () => {
      if (state.hoveredTraitId === trait.id) {
        state.hoveredTraitId = null;
        renderBoard();
      }
    });

    return card;
  }

  // 渲染：底部选中棋子详情栏
  function renderInspector() {
    const key = state.selectedCellKey;
    const placed = key ? state.placedPieces[key] : null;

    if (!placed) {
      el.inspectorEmpty.classList.remove('hidden');
      el.inspectorBody.classList.add('hidden');
      el.bottomInspector.classList.add('is-empty');
      return;
    }

    el.inspectorEmpty.classList.add('hidden');
    el.inspectorBody.classList.remove('hidden');
    el.bottomInspector.classList.remove('is-empty');

    const def = getPieceDef(placed.pieceId);
    const [r, c] = key.split(',').map(Number);
    const evalRes = evaluatePieceTraits(placed);
    const bannedIds = getBannedTraitsOfPiece(placed.pieceId, evalRes.extra);

    el.inspPieceName.textContent = def ? def.name : placed.pieceId;
    el.inspPiecePos.textContent = `(${r + 1}, ${c + 1})`;

    const stage = placed.stage === 2 ? 2 : 1;
    el.btnStage1.classList.toggle('active', stage === 1);
    el.btnStage2.classList.toggle('active', stage === 2);

    // 技能特质展示（直接只显示当前阶段数字）
    if (def?.trait) {
      el.inspTraitBox.classList.remove('hidden');
      el.inspTraitLabel.textContent = def.trait.label || '特质';
      el.inspTraitText.textContent = formatTraitText(def.trait.text, stage);
    } else {
      el.inspTraitBox.classList.add('hidden');
    }

    // 可调触发次数滑块
    const tMeta = state.lastPieceTriggerMeta?.[key];
    if (tMeta) {
      el.triggerControlWrap.classList.remove('hidden');
      el.inputTriggerRange.max = String(tMeta.maxTriggers);
      el.inputTriggerRange.value = String(tMeta.usedTriggers);
      el.triggerCountLabel.textContent = `${tMeta.usedTriggers} / ${tMeta.maxTriggers} 次 (上限${tMeta.finalCap}层)`;
    } else {
      el.triggerControlWrap.classList.add('hidden');
    }

    el.inspTraits.innerHTML =
      evalRes.innate
        .map((tId) => {
          const t = CFG.traits[tId];
          return `<span class="trait-pill" style="color:${t.color};background:${t.bg}">${t.name}</span>`;
        })
        .join('') +
      (evalRes.extra
        ? `<span class="trait-pill extra" style="color:${CFG.traits[evalRes.extra].color};background:${CFG.traits[evalRes.extra].bg}">${CFG.traits[evalRes.extra].name}(转职)</span>`
        : '');

    if (bannedIds.length > 0) {
      const names = bannedIds.map((id) => CFG.traits[id]?.name || id).join('、');
      el.inspBanWarning.textContent = `⚠ 所属盟约（${names}）已被禁用`;
      el.inspBanWarning.classList.remove('hidden');
    } else {
      el.inspBanWarning.classList.add('hidden');
    }

    document.querySelectorAll('.dir-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.dir === placed.dir);
    });

    // 攻击范围预设下拉
    const ranges = getPieceRanges(placed.pieceId);
    el.selectPieceRangePreset.innerHTML = '';
    ranges.forEach((rg) => {
      const opt = document.createElement('option');
      opt.value = rg.id;
      opt.textContent = `范围：${rg.name}`;
      el.selectPieceRangePreset.appendChild(opt);
    });
    el.selectPieceRangePreset.value = placed.rangeId || ranges[0]?.id || 'default';

    // 装备下拉刷新
    populateEquipSelects();
    el.selectWeapon.value = placed.weaponId || '';
    el.selectTransferItem.value = placed.itemId || '';

    el.transferStatus.textContent = evalRes.message;
    el.transferStatus.className = 'transfer-status' + (evalRes.status === 'ok' ? ' ok' : evalRes.status === 'warn' ? ' warn' : '');
  }

  function populateEquipSelects() {
    el.selectWeapon.innerHTML = '<option value="">-- 武器栏（空）--</option>';
    el.selectTransferItem.innerHTML = '<option value="">-- 道具栏（空）--</option>';

    state.equipmentList.forEach((eq) => {
      if (eq.role === 'transferItem') {
        const opt = document.createElement('option');
        opt.value = eq.id;
        opt.textContent = `${eq.name}（转职道具）`;
        el.selectTransferItem.appendChild(opt);
      } else {
        const opt = document.createElement('option');
        opt.value = eq.id;
        const suffix = eq.role === 'weapon' && eq.targetTrait
          ? `→${CFG.traits[eq.targetTrait]?.name || eq.targetTrait}`
          : '普通';
        opt.textContent = `${eq.name}（${suffix}）`;
        el.selectWeapon.appendChild(opt);
      }
    });
  }

  // ==================== 攻击范围设置模式 ====================
  function renderRangeEditor() {
    const pieceId = state.rangeEditorPieceId || CFG.pieces[0]?.id;
    const def = getPieceDef(pieceId);
    if (!def) return;

    const ranges = ensureEditablePieceRanges(pieceId);
    let current = ranges.find((r) => r.id === state.rangeEditorPresetId);
    if (!current) {
      current = ranges[0];
      state.rangeEditorPresetId = current.id;
    }

    el.rangeEditorMeta.textContent = `正在编辑：${def.name} · 共 ${ranges.length} 套攻击范围（点击或拖动格子绘制朝右 ▶ 时的范围）`;

    // 预设标签
    el.rangePresetTabs.innerHTML = '';
    ranges.forEach((rg) => {
      const btn = document.createElement('button');
      btn.className = 'filter-tab' + (rg.id === current.id ? ' active' : '');
      btn.textContent = rg.name;
      btn.addEventListener('click', () => {
        state.rangeEditorPresetId = rg.id;
        renderRangeEditor();
      });
      el.rangePresetTabs.appendChild(btn);
    });

    // 快捷模板按钮
    el.rangeTemplateBtns.innerHTML = '';
    CFG.rangeTemplates.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-secondary btn-sm';
      btn.textContent = tpl.name;
      btn.addEventListener('click', () => {
        current.cells = tpl.cells.map((p) => [...p]);
        saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
        renderRangeEditor();
        showToast(`已套用模板：${tpl.name}`);
      });
      el.rangeTemplateBtns.appendChild(btn);
    });

    // 9x9 相对网格（dr: -4..4, dc: -4..4）
    const cellSet = new Set(current.cells.map(([dr, dc]) => `${dr},${dc}`));
    const pieceImg = getPieceImage(pieceId);
    el.rangeEditorGrid.innerHTML = '';

    for (let dr = -4; dr <= 4; dr++) {
      for (let dc = -4; dc <= 4; dc++) {
        const k = `${dr},${dc}`;
        const inRange = cellSet.has(k);
        const isCenter = dr === 0 && dc === 0;
        const cell = document.createElement('div');
        cell.className = 'range-cell' + (inRange ? ' in-range' : '') + (isCenter ? ' center-cell' : '');

        if (isCenter) {
          cell.innerHTML = `
            ${pieceImg ? `<img src="${pieceImg}" alt="" />` : ''}
            <span class="range-center-arrow">▶</span>
          `;
        }

        const applyToggle = (val) => {
          const exists = current.cells.some(([r, c]) => r === dr && c === dc);
          if (val && !exists) current.cells.push([dr, dc]);
          else if (!val && exists) current.cells = current.cells.filter(([r, c]) => !(r === dr && c === dc));
          saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
          renderRangeEditor();
        };

        cell.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          state.isPaintingRange = true;
          state.rangePaintVal = !inRange;
          applyToggle(state.rangePaintVal);
        });

        cell.addEventListener('mouseenter', () => {
          if (state.isPaintingRange) {
            applyToggle(state.rangePaintVal);
          }
        });

        el.rangeEditorGrid.appendChild(cell);
      }
    }
  }

  // ==================== 装备 / 转职设置模式 ====================
  function renderEquipEditor() {
    el.equipEditorGrid.innerHTML = '';
    const traitOptionsHtml = '<option value="">-- 无目标盟约 --</option>' +
      Object.values(CFG.traits).map((t) => `<option value="${t.id}">${t.name}</option>`).join('');

    state.equipmentList.forEach((eq) => {
      const imgUrl = getEquipImage(eq.id);
      const card = document.createElement('div');
      card.className = 'equip-edit-card';
      card.innerHTML = `
        <div class="equip-edit-top">
          <button class="equip-edit-img-btn" title="点击更换该装备图片">
            <img src="${imgUrl}" alt="${eq.name}" />
          </button>
          <div class="equip-edit-fields">
            <input type="text" class="search-input eq-name-input" value="${eq.name}" placeholder="装备名称" />
            <select class="select-input eq-role-select">
              <option value="weapon" ${eq.role === 'weapon' ? 'selected' : ''}>转职武器</option>
              <option value="transferItem" ${eq.role === 'transferItem' ? 'selected' : ''}>转职道具</option>
              <option value="normal" ${eq.role === 'normal' ? 'selected' : ''}>普通装备</option>
            </select>
          </div>
        </div>
        <select class="select-input eq-trait-select" ${eq.role !== 'weapon' ? 'disabled' : ''}>
          ${traitOptionsHtml}
        </select>
      `;

      const traitSel = card.querySelector('.eq-trait-select');
      traitSel.value = eq.targetTrait || '';

      card.querySelector('.equip-edit-img-btn').addEventListener('click', () => {
        triggerImageUpload(`equip:${eq.id}`);
      });

      card.querySelector('.eq-name-input').addEventListener('change', (e) => {
        eq.name = e.target.value.trim() || eq.id;
        eq.short = eq.name.slice(0, 2);
        saveStorage(STORAGE_EQUIP_KEY, state.equipmentList);
        renderEquipLibrary();
        renderBoard();
        renderInspector();
      });

      card.querySelector('.eq-role-select').addEventListener('change', (e) => {
        eq.role = e.target.value;
        traitSel.disabled = eq.role !== 'weapon';
        saveStorage(STORAGE_EQUIP_KEY, state.equipmentList);
        renderEquipLibrary();
        renderBoard();
        renderSynergies();
        renderInspector();
      });

      traitSel.addEventListener('change', (e) => {
        eq.targetTrait = e.target.value;
        saveStorage(STORAGE_EQUIP_KEY, state.equipmentList);
        renderEquipLibrary();
        renderBoard();
        renderSynergies();
        renderInspector();
      });

      el.equipEditorGrid.appendChild(card);
    });
  }

  // 渲染：模板与已保存列表
  function renderPresets() {
    el.templateList.innerHTML = '';
    el.quickBoardsList.innerHTML = '';

    const allBoards = [
      ...CFG.boardTemplates.map((t) => ({ ...t, builtin: true })),
      ...state.savedBoards.map((b) => ({ ...b, builtin: false }))
    ];

    CFG.boardTemplates.forEach((tpl) => {
      el.templateList.appendChild(createPresetRow(tpl.name, `${tpl.rows}×${tpl.cols} · 内置模板`, () => {
        applyBoardTemplate(tpl, false);
        showToast(`已载入模板：${tpl.name}`);
      }));
    });

    el.savedBoardsList.innerHTML = '';
    if (state.savedBoards.length === 0) {
      el.savedBoardsList.innerHTML = '<div class="empty-state">暂无已保存的棋盘</div>';
    } else {
      state.savedBoards.forEach((b, idx) => {
        el.savedBoardsList.appendChild(createPresetRow(b.name, `${b.rows}×${b.cols}`, () => {
          applyBoardTemplate(b, false);
          showToast(`已载入棋盘：${b.name}`);
        }, () => {
          state.savedBoards.splice(idx, 1);
          saveStorage(STORAGE_BOARDS_KEY, state.savedBoards);
          renderPresets();
          showToast('已删除保存的棋盘');
        }));
      });
    }

    allBoards.forEach((b) => {
      el.quickBoardsList.appendChild(createPresetRow(b.name, `${b.rows}×${b.cols}${b.builtin ? ' · 模板' : ' · 自定义'}`, () => {
        applyBoardTemplate(b, false);
        showToast(`已切换棋盘：${b.name}`);
      }));
    });

    el.savedFormationsList.innerHTML = '';
    if (state.savedFormations.length === 0) {
      el.savedFormationsList.innerHTML = '<div class="empty-state">暂无已保存的阵容</div>';
    } else {
      state.savedFormations.forEach((f, idx) => {
        const pieceCount = Object.keys(f.placedPieces || {}).length;
        el.savedFormationsList.appendChild(createPresetRow(f.name, `${f.rows}×${f.cols} · ${pieceCount} 棋子`, () => {
          state.rows = f.rows;
          state.cols = f.cols;
          state.grid = cloneGrid(f.grid);
          state.placedPieces = JSON.parse(JSON.stringify(f.placedPieces || {}));
          state.selectedCellKey = null;
          el.inputRows.value = state.rows;
          el.inputCols.value = state.cols;
          renderAll();
          showToast(`已载入阵容：${f.name}`);
        }, () => {
          state.savedFormations.splice(idx, 1);
          saveStorage(STORAGE_FORMATIONS_KEY, state.savedFormations);
          renderPresets();
          showToast('已删除保存的阵容');
        }));
      });
    }
  }

  function createPresetRow(name, meta, onLoad, onDelete) {
    const row = document.createElement('div');
    row.className = 'preset-item';
    row.innerHTML = `
      <div class="preset-item-info">
        <div class="preset-item-name">${name}</div>
        <div class="preset-item-meta">${meta}</div>
      </div>
    `;
    row.querySelector('.preset-item-info').addEventListener('click', onLoad);
    if (onDelete) {
      const del = document.createElement('button');
      del.className = 'preset-del-btn';
      del.textContent = '✕';
      del.title = '删除';
      del.addEventListener('click', (e) => { e.stopPropagation(); onDelete(); });
      row.appendChild(del);
    }
    return row;
  }

  function renderAll() {
    renderLibraryFiltersAndBans();
    renderPieceLibrary();
    renderEquipLibrary();
    renderBoard();
    renderSynergies();
    renderInspector();
    renderPresets();
  }

  function triggerImageUpload(targetKey) {
    state.pendingImageTarget = targetKey;
    el.fileImageInput.click();
  }

  // 三栏尺寸与收起
  function applyLayout() {
    const l = state.layout;
    el.panelLeft.style.width = `${l.leftWidth}px`;
    el.panelRight.style.width = `${l.rightWidth}px`;
    el.bottomInspector.style.height = `${l.bottomHeight}px`;

    el.panelLeft.classList.toggle('collapsed', l.leftCollapsed);
    el.panelRight.classList.toggle('collapsed', l.rightCollapsed);
    el.bottomInspector.classList.toggle('collapsed', l.bottomCollapsed);
    el.bottomDock.classList.toggle('is-collapsed', l.bottomCollapsed);
    el.topStageDock.classList.toggle('collapsed', Boolean(l.topCollapsed));
    el.btnToggleTopBar.textContent = l.topCollapsed ? '▼' : '▲';

    // 底部详情栏与范围/装备视图自动避让左、右悬浮面板
    const leftGap = l.leftCollapsed ? 18 : l.leftWidth + 18;
    const rightGap = l.rightCollapsed ? 18 : l.rightWidth + 18;
    el.bottomDock.style.left = `${leftGap}px`;
    el.bottomDock.style.right = `${rightGap}px`;
    el.stageRangeView.style.paddingLeft = `${leftGap}px`;
    el.stageRangeView.style.paddingRight = `${rightGap}px`;
    el.stageEquipView.style.paddingLeft = `${leftGap}px`;
    el.stageEquipView.style.paddingRight = `${rightGap}px`;

    el.resizerLeft.classList.toggle('collapsed-resizer', l.leftCollapsed);
    el.resizerRight.classList.toggle('collapsed-resizer', l.rightCollapsed);
    el.resizerBottom.classList.toggle('collapsed-resizer', l.bottomCollapsed);

    el.btnToggleLeft.textContent = l.leftCollapsed ? '▶' : '◀';
    el.btnToggleRight.textContent = l.rightCollapsed ? '◀' : '▶';
    el.btnToggleBottom.textContent = l.bottomCollapsed ? '▲' : '▼';

    el.chkAutoExpandBottom.checked = Boolean(l.autoExpandBottom);
    const allCollapsed = l.leftCollapsed && l.rightCollapsed && l.bottomCollapsed;
    el.btnFocusBoard.textContent = allCollapsed ? '恢复面板' : '简洁棋盘';
  }

  function setupPanelResizers() {
    let activeDrag = null;
    function startDrag(type, e) {
      if (e.target.closest('.collapse-handle')) return;
      if ((type === 'left' && state.layout.leftCollapsed) || (type === 'right' && state.layout.rightCollapsed) || (type === 'bottom' && state.layout.bottomCollapsed)) return;
      e.preventDefault();
      activeDrag = {
        type, startX: e.clientX, startY: e.clientY,
        startVal: type === 'left' ? state.layout.leftWidth : type === 'right' ? state.layout.rightWidth : state.layout.bottomHeight
      };
      document.body.style.userSelect = 'none';
      document.body.classList.add('is-resizing');
      if (type === 'left') el.resizerLeft.classList.add('dragging');
      if (type === 'right') el.resizerRight.classList.add('dragging');
      if (type === 'bottom') el.resizerBottom.classList.add('dragging');
    }

    el.resizerLeft.addEventListener('mousedown', (e) => startDrag('left', e));
    el.resizerRight.addEventListener('mousedown', (e) => startDrag('right', e));
    el.resizerBottom.addEventListener('mousedown', (e) => startDrag('bottom', e));

    window.addEventListener('mousemove', (e) => {
      if (!activeDrag) return;
      if (activeDrag.type === 'left') state.layout.leftWidth = Math.max(200, Math.min(680, activeDrag.startVal + (e.clientX - activeDrag.startX)));
      else if (activeDrag.type === 'right') state.layout.rightWidth = Math.max(195, Math.min(640, activeDrag.startVal - (e.clientX - activeDrag.startX)));
      else state.layout.bottomHeight = Math.max(100, Math.min(420, activeDrag.startVal - (e.clientY - activeDrag.startY)));
      applyLayout();
    });

    window.addEventListener('mouseup', () => {
      if (!activeDrag) return;
      activeDrag = null;
      document.body.style.userSelect = '';
      document.body.classList.remove('is-resizing');
      el.resizerLeft.classList.remove('dragging');
      el.resizerRight.classList.remove('dragging');
      el.resizerBottom.classList.remove('dragging');
      saveStorage(STORAGE_LAYOUT_KEY, state.layout);
    });

    el.btnToggleLeft.addEventListener('click', (e) => { e.stopPropagation(); state.layout.leftCollapsed = !state.layout.leftCollapsed; saveStorage(STORAGE_LAYOUT_KEY, state.layout); applyLayout(); });
    el.btnToggleRight.addEventListener('click', (e) => { e.stopPropagation(); state.layout.rightCollapsed = !state.layout.rightCollapsed; saveStorage(STORAGE_LAYOUT_KEY, state.layout); applyLayout(); });
    el.btnToggleBottom.addEventListener('click', (e) => { e.stopPropagation(); state.layout.bottomCollapsed = !state.layout.bottomCollapsed; saveStorage(STORAGE_LAYOUT_KEY, state.layout); applyLayout(); });
    el.btnToggleTopBar.addEventListener('click', (e) => { e.stopPropagation(); state.layout.topCollapsed = !state.layout.topCollapsed; saveStorage(STORAGE_LAYOUT_KEY, state.layout); applyLayout(); });

    el.btnFocusBoard.addEventListener('click', () => {
      const allCollapsed = state.layout.leftCollapsed && state.layout.rightCollapsed && state.layout.bottomCollapsed && state.layout.topCollapsed;
      state.layout.leftCollapsed = !allCollapsed;
      state.layout.rightCollapsed = !allCollapsed;
      state.layout.bottomCollapsed = !allCollapsed;
      state.layout.topCollapsed = !allCollapsed;
      saveStorage(STORAGE_LAYOUT_KEY, state.layout);
      applyLayout();
    });

    el.chkAutoExpandBottom.addEventListener('change', () => {
      state.layout.autoExpandBottom = el.chkAutoExpandBottom.checked;
      saveStorage(STORAGE_LAYOUT_KEY, state.layout);
    });
  }

  function bindEvents() {
    window.addEventListener('mouseup', () => {
      state.isPainting = false;
      state.isPaintingRange = false;
    });

    el.btnModeEdit.addEventListener('click', () => setMode('edit'));
    el.btnModeDeploy.addEventListener('click', () => setMode('deploy'));
    el.btnModeRange.addEventListener('click', () => setMode('range'));
    el.btnModeEquip.addEventListener('click', () => setMode('equip'));

    el.tabLibPieces.addEventListener('click', () => setLeftLibTab('pieces'));
    el.tabLibEquip.addEventListener('click', () => setLeftLibTab('equip'));

    el.inputPieceSearch.addEventListener('input', (e) => {
      state.pieceSearch = e.target.value;
      renderPieceLibrary();
    });

    el.btnFilterAll.addEventListener('click', () => {
      state.libraryFilter = 'all';
      renderLibraryFiltersAndBans();
      renderPieceLibrary();
    });

    el.btnFilterFav.addEventListener('click', () => {
      state.libraryFilter = 'fav';
      renderLibraryFiltersAndBans();
      renderPieceLibrary();
    });

    el.selectTraitFilter.addEventListener('change', (e) => {
      state.libraryFilter = e.target.value || 'all';
      renderLibraryFiltersAndBans();
      renderPieceLibrary();
    });

    el.btnToggleBanBox.addEventListener('click', () => {
      state.banBoxOpen = !state.banBoxOpen;
      renderLibraryFiltersAndBans();
    });

    el.btnEnableAllTraits.addEventListener('click', () => {
      state.bannedTraits = [];
      saveStorage(STORAGE_BANNED_KEY, state.bannedTraits);
      renderLibraryFiltersAndBans();
      renderPieceLibrary();
      renderBoard();
      renderInspector();
      showToast('已启用全部盟约');
    });

    el.btnDisableAllTraits.addEventListener('click', () => {
      const allIds = Object.keys(CFG.traits);
      state.bannedTraits = [...allIds];
      saveStorage(STORAGE_BANNED_KEY, state.bannedTraits);
      checkPlacedBannedNotice(allIds);
      renderLibraryFiltersAndBans();
      renderPieceLibrary();
      renderBoard();
      renderInspector();
    });

    el.chkShowAllRanges.addEventListener('change', () => {
      state.showAllRanges = el.chkShowAllRanges.checked;
      renderBoard();
    });

    // 8人 / 9人 模式切换
    function setMaxPieces(cap) {
      state.maxPieces = cap;
      el.btnCap8.classList.toggle('active', cap === 8);
      el.btnCap9.classList.toggle('active', cap === 9);
      state.layout.maxPieces = cap;
      saveStorage(STORAGE_LAYOUT_KEY, state.layout);
      renderBoard();
      showToast(`已切换为 ${cap} 人上限模式`);
    }
    el.btnCap8.addEventListener('click', () => setMaxPieces(8));
    el.btnCap9.addEventListener('click', () => setMaxPieces(9));

    // 棋盘滚轮缩放 + 右键/中键拖动平移 + 重置视角
    el.boardViewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      state.boardZoom = Math.max(0.5, Math.min(1.8, Number((state.boardZoom + delta).toFixed(2))));
      applyBoardTransform();
    }, { passive: false });

    let isPanningBoard = false;
    let panStartX = 0, panStartY = 0, panOrigX = 0, panOrigY = 0;

    el.boardViewport.addEventListener('contextmenu', (e) => e.preventDefault());
    el.boardViewport.addEventListener('mousedown', (e) => {
      const isRightOrMid = e.button === 2 || e.button === 1;
      const isLeftOnEmptyBg = e.button === 0 && !e.target.closest('.board-cell');
      if (isRightOrMid || isLeftOnEmptyBg) {
        e.preventDefault();
        isPanningBoard = true;
        panStartX = e.clientX;
        panStartY = e.clientY;
        panOrigX = state.boardPanX;
        panOrigY = state.boardPanY;
        el.boardViewport.classList.add('panning');
      }
    });

    // 垃圾桶拖放删除棋子
    el.trashDropZone.addEventListener('dragover', (e) => {
      if (!state.dragPayload || state.dragPayload.type !== 'board') return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      el.trashDropZone.classList.add('trash-over');
    });
    el.trashDropZone.addEventListener('dragleave', () => {
      el.trashDropZone.classList.remove('trash-over');
    });
    el.trashDropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      el.trashDropZone.classList.remove('trash-ready', 'trash-over');
      if (!state.dragPayload || state.dragPayload.type !== 'board') return;
      const fromKey = state.dragPayload.fromKey;
      state.dragPayload = null;
      if (state.placedPieces[fromKey]) {
        const name = getPieceDef(state.placedPieces[fromKey].pieceId)?.name || '棋子';
        delete state.placedPieces[fromKey];
        if (state.selectedCellKey === fromKey) state.selectedCellKey = null;
        renderBoard();
        renderSynergies();
        renderInspector();
        showToast(`已移除 ${name}`);
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (!isPanningBoard) return;
      state.boardPanX = panOrigX + (e.clientX - panStartX);
      state.boardPanY = panOrigY + (e.clientY - panStartY);
      applyBoardTransform();
    });
    window.addEventListener('mouseup', () => {
      if (isPanningBoard) {
        isPanningBoard = false;
        el.boardViewport.classList.remove('panning');
      }
    });

    el.btnResetView.addEventListener('click', () => {
      fitBoardToViewport();
    });

    // 快捷切换下一张地图（按钮 + 快捷键 T）
    function switchNextMap() {
      if (!CFG.boardTemplates || CFG.boardTemplates.length === 0) return;
      state.currentTemplateIdx = (state.currentTemplateIdx + 1) % CFG.boardTemplates.length;
      const nextTpl = CFG.boardTemplates[state.currentTemplateIdx];
      applyBoardTemplate(nextTpl, false);
      showToast(`已切换地图：${nextTpl.name}`);
    }
    el.btnNextMap.addEventListener('click', switchNextMap);

    // 一键全切 1阶 / 2阶
    el.btnToggleAllStage.addEventListener('click', () => {
      const pieces = Object.values(state.placedPieces);
      if (pieces.length === 0) {
        showToast('场上暂无棋子');
        return;
      }
      const allStage2 = pieces.every((p) => p.stage === 2);
      const nextStage = allStage2 ? 1 : 2;
      pieces.forEach((p) => {
        p.stage = nextStage;
        p.triggerCount = null; // 切换阶段后重置为默认吃满新上限
      });
      renderBoard();
      renderSynergies();
      renderInspector();
      showToast(`已将场上全部棋子切换为 ${nextStage} 阶段`);
    });

    // 单个棋子 1阶 / 2阶 切换
    function setSelectedPieceStage(stage) {
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      const p = state.placedPieces[state.selectedCellKey];
      p.stage = stage;
      p.triggerCount = null;
      renderBoard();
      renderSynergies();
      renderInspector();
    }
    el.btnStage1.addEventListener('click', () => setSelectedPieceStage(1));
    el.btnStage2.addEventListener('click', () => setSelectedPieceStage(2));

    // 可调触发次数滑块
    el.inputTriggerRange.addEventListener('input', () => {
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      const p = state.placedPieces[state.selectedCellKey];
      p.triggerCount = Number(el.inputTriggerRange.value);
      renderSynergies();
      renderInspector();
    });

    // 四时期叠层勾选开关
    const bindPhaseChk = (chk, key) => {
      chk.addEventListener('change', () => {
        state.phaseFilter[key] = chk.checked;
        renderSynergies();
      });
    };
    bindPhaseChk(el.chkPhaseObtain, 'obtain');
    bindPhaseChk(el.chkPhasePrepStart, 'prep_start');
    bindPhaseChk(el.chkPhaseBattle, 'battle');
    bindPhaseChk(el.chkPhasePrepEnd, 'prep_end');

    // 原图参考悬浮小窗（开关 / 拖动 / 透明度 / 导入 / Ctrl+V粘贴）
    el.btnToggleRefMap.addEventListener('click', () => {
      el.refPipWindow.classList.toggle('hidden');
    });
    el.btnCloseRefPip.addEventListener('click', () => {
      el.refPipWindow.classList.add('hidden');
    });
    el.refPipOpacity.addEventListener('input', () => {
      el.refPipWindow.style.opacity = String(Number(el.refPipOpacity.value) / 100);
    });
    el.btnImportRefImg.addEventListener('click', () => el.fileRefImgInput.click());
    el.fileRefImgInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        updateRefPipImage(ev.target.result);
        el.refPipWindow.classList.remove('hidden');
        showToast('已导入原图参考');
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    });

    // 支持打开原图小窗时直接 Ctrl+V 粘贴剪贴板截图
    window.addEventListener('paste', (e) => {
      if (el.refPipWindow.classList.contains('hidden')) return;
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              updateRefPipImage(ev.target.result);
              showToast('已粘贴截图到原图参考');
            };
            reader.readAsDataURL(file);
          }
          break;
        }
      }
    });

    let isDraggingPip = false, pipStartX = 0, pipStartY = 0, pipOrigLeft = 0, pipOrigTop = 0;
    el.refPipHeader.addEventListener('mousedown', (e) => {
      if (e.target.closest('button') || e.target.closest('input')) return;
      e.preventDefault();
      isDraggingPip = true;
      const rect = el.refPipWindow.getBoundingClientRect();
      const parentRect = el.stageBoardView.getBoundingClientRect();
      el.refPipWindow.style.right = 'auto';
      el.refPipWindow.style.left = `${rect.left - parentRect.left}px`;
      el.refPipWindow.style.top = `${rect.top - parentRect.top}px`;
      pipStartX = e.clientX;
      pipStartY = e.clientY;
      pipOrigLeft = rect.left - parentRect.left;
      pipOrigTop = rect.top - parentRect.top;
    });
    window.addEventListener('mousemove', (e) => {
      if (!isDraggingPip) return;
      el.refPipWindow.style.left = `${pipOrigLeft + (e.clientX - pipStartX)}px`;
      el.refPipWindow.style.top = `${pipOrigTop + (e.clientY - pipStartY)}px`;
    });
    window.addEventListener('mouseup', () => { isDraggingPip = false; });

    el.btnApplySize.addEventListener('click', () => resizeBoard(el.inputRows.value, el.inputCols.value));

    document.querySelectorAll('.brush-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.brush = btn.dataset.brush;
        document.querySelectorAll('.brush-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const isDir = state.brush === 'dir_deploy' || state.brush === 'dir_block';
        el.brushDirRow.classList.toggle('hidden', !isDir);
      });
    });

    document.querySelectorAll('.brush-dir-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.brushDir = Number(btn.dataset.bdir);
        document.querySelectorAll('.brush-dir-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    el.btnFillAll.addEventListener('click', () => { state.grid = state.grid.map((r) => r.map(() => 1)); renderBoard(); });
    el.btnClearAllCells.addEventListener('click', () => { state.grid = state.grid.map((r) => r.map(() => 0)); pruneInvalidPieces(); renderAll(); });
    el.btnClearPieces.addEventListener('click', () => { state.placedPieces = {}; state.selectedCellKey = null; renderBoard(); renderSynergies(); renderInspector(); showToast('已清空场上所有棋子'); });

    el.btnToggleInactiveSynergies.addEventListener('click', () => { state.showInactiveSynergies = !state.showInactiveSynergies; renderSynergies(); });

    // 朝向与攻击范围预设切换
    document.querySelectorAll('.dir-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
        state.placedPieces[state.selectedCellKey].dir = btn.dataset.dir;
        renderBoard();
        renderSynergies();
        renderInspector();
      });
    });

    el.selectPieceRangePreset.addEventListener('change', () => {
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      state.placedPieces[state.selectedCellKey].rangeId = el.selectPieceRangePreset.value;
      renderBoard();
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.key === 't' || e.key === 'T') {
        switchNextMap();
        return;
      }
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      if (e.key === 'r' || e.key === 'R') {
        const order = ['up', 'right', 'down', 'left'];
        const cur = state.placedPieces[state.selectedCellKey].dir;
        state.placedPieces[state.selectedCellKey].dir = order[(order.indexOf(cur) + 1) % 4];
        renderBoard();
        renderSynergies();
        renderInspector();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        delete state.placedPieces[state.selectedCellKey];
        state.selectedCellKey = null;
        renderBoard();
        renderSynergies();
        renderInspector();
      }
    });

    el.btnRemovePiece.addEventListener('click', () => {
      if (!state.selectedCellKey) return;
      delete state.placedPieces[state.selectedCellKey];
      state.selectedCellKey = null;
      renderBoard();
      renderSynergies();
      renderInspector();
    });

    el.selectWeapon.addEventListener('change', () => {
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      state.placedPieces[state.selectedCellKey].weaponId = el.selectWeapon.value;
      renderBoard();
      renderSynergies();
      renderInspector();
    });

    el.selectTransferItem.addEventListener('change', () => {
      if (!state.selectedCellKey || !state.placedPieces[state.selectedCellKey]) return;
      state.placedPieces[state.selectedCellKey].itemId = el.selectTransferItem.value;
      renderBoard();
      renderSynergies();
      renderInspector();
    });

    // 图片上传（棋子 / 装备）
    el.btnUploadPieceImg.addEventListener('click', () => {
      const placed = state.placedPieces[state.selectedCellKey];
      if (placed) triggerImageUpload(`piece:${placed.pieceId}`);
    });
    el.btnResetPieceImg.addEventListener('click', () => {
      const placed = state.placedPieces[state.selectedCellKey];
      if (!placed) return;
      delete state.customImages[`piece:${placed.pieceId}`];
      saveStorage(STORAGE_IMAGES_KEY, state.customImages);
      renderPieceLibrary();
      renderBoard();
      showToast('已重置该棋子图片');
    });

    el.btnRangeUploadPieceImg.addEventListener('click', () => {
      if (state.rangeEditorPieceId) triggerImageUpload(`piece:${state.rangeEditorPieceId}`);
    });
    el.btnRangeResetPieceImg.addEventListener('click', () => {
      if (!state.rangeEditorPieceId) return;
      delete state.customImages[`piece:${state.rangeEditorPieceId}`];
      saveStorage(STORAGE_IMAGES_KEY, state.customImages);
      renderPieceLibrary();
      renderRangeEditor();
      showToast('已重置该棋子图片');
    });

    el.fileImageInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file || !state.pendingImageTarget) return;
      compressImageFile(file, (dataUrl) => {
        state.customImages[state.pendingImageTarget] = dataUrl;
        saveStorage(STORAGE_IMAGES_KEY, state.customImages);
        state.pendingImageTarget = null;
        renderPieceLibrary();
        renderEquipLibrary();
        renderBoard();
        if (state.mode === 'range') renderRangeEditor();
        if (state.mode === 'equip') renderEquipEditor();
        showToast('图片已更新');
      });
      e.target.value = '';
    });

    // 攻击范围预设管理按钮
    el.btnAddRangePreset.addEventListener('click', () => {
      const ranges = ensureEditablePieceRanges(state.rangeEditorPieceId);
      const name = prompt('请输入新攻击范围的名称（例如：技能1 / 模组）：', `范围 ${ranges.length + 1}`);
      if (!name || !name.trim()) return;
      const newId = 'rng_' + Date.now();
      ranges.push({ id: newId, name: name.trim(), cells: [[0, 0], [0, 1]] });
      state.rangeEditorPresetId = newId;
      saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
      renderRangeEditor();
      showToast(`已新增范围：${name.trim()}`);
    });

    el.btnRenameRangePreset.addEventListener('click', () => {
      const ranges = ensureEditablePieceRanges(state.rangeEditorPieceId);
      const cur = ranges.find((r) => r.id === state.rangeEditorPresetId);
      if (!cur) return;
      const name = prompt('请输入新的范围名称：', cur.name);
      if (!name || !name.trim()) return;
      cur.name = name.trim();
      saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
      renderRangeEditor();
    });

    el.btnDeleteRangePreset.addEventListener('click', () => {
      const ranges = ensureEditablePieceRanges(state.rangeEditorPieceId);
      if (ranges.length <= 1) {
        showToast('至少保留一套攻击范围');
        return;
      }
      state.customPieceRanges[state.rangeEditorPieceId] = ranges.filter((r) => r.id !== state.rangeEditorPresetId);
      state.rangeEditorPresetId = state.customPieceRanges[state.rangeEditorPieceId][0].id;
      saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
      renderRangeEditor();
      showToast('已删除该套范围');
    });

    el.btnClearRangeGrid.addEventListener('click', () => {
      const ranges = ensureEditablePieceRanges(state.rangeEditorPieceId);
      const cur = ranges.find((r) => r.id === state.rangeEditorPresetId);
      if (!cur) return;
      cur.cells = [];
      saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
      renderRangeEditor();
    });

    // 新增自定义装备
    el.btnAddCustomEquip.addEventListener('click', () => {
      const name = prompt('请输入新装备名称：', `自定义装备 ${state.equipmentList.length + 1}`);
      if (!name || !name.trim()) return;
      state.equipmentList.push({
        id: 'eq_custom_' + Date.now(),
        name: name.trim(),
        short: name.trim().slice(0, 2),
        role: 'weapon',
        targetTrait: Object.keys(CFG.traits)[0] || '',
        image: state.equipmentList[0]?.image || ''
      });
      saveStorage(STORAGE_EQUIP_KEY, state.equipmentList);
      renderEquipEditor();
      renderEquipLibrary();
      showToast('已新增装备');
    });

    // 左侧保存子标签
    el.tabSavedFormations.addEventListener('click', () => {
      el.tabSavedFormations.classList.add('active');
      el.tabQuickBoards.classList.remove('active');
      el.savedFormationsList.classList.remove('hidden');
      el.quickBoardsList.classList.add('hidden');
    });
    el.tabQuickBoards.addEventListener('click', () => {
      el.tabQuickBoards.classList.add('active');
      el.tabSavedFormations.classList.remove('active');
      el.quickBoardsList.classList.remove('hidden');
      el.savedFormationsList.classList.add('hidden');
    });

    // 保存棋盘 / 阵容 / 导出 / 导入
    el.btnSaveBoard.addEventListener('click', () => {
      const name = prompt('请输入棋盘名称：', `自定义棋盘 ${state.rows}×${state.cols}`);
      if (!name || !name.trim()) return;
      state.savedBoards.unshift({
        id: 'board_' + Date.now(), name: name.trim(),
        rows: state.rows, cols: state.cols, grid: cloneGrid(state.grid),
        refImage: state.currentRefImage || ''
      });
      saveStorage(STORAGE_BOARDS_KEY, state.savedBoards);
      renderPresets();
      showToast(`已保存棋盘：${name.trim()}`);
    });

    el.btnSaveFormation.addEventListener('click', () => {
      const name = prompt('请输入阵容名称：', `阵容 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`);
      if (!name || !name.trim()) return;
      state.savedFormations.unshift({
        id: 'form_' + Date.now(), name: name.trim(),
        rows: state.rows, cols: state.cols, grid: cloneGrid(state.grid),
        placedPieces: JSON.parse(JSON.stringify(state.placedPieces))
      });
      saveStorage(STORAGE_FORMATIONS_KEY, state.savedFormations);
      renderPresets();
      showToast(`已保存阵容：${name.trim()}`);
    });

    el.btnExportJson.addEventListener('click', () => {
      const payload = {
        version: 4, exportedAt: new Date().toISOString(),
        rows: state.rows, cols: state.cols, grid: state.grid,
        placedPieces: state.placedPieces,
        customPieceRanges: state.customPieceRanges,
        equipmentList: state.equipmentList,
        customTiers: state.customTiers
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `board-formation-${state.rows}x${state.cols}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已导出 JSON 文件');
    });

    // 导出为可直接覆盖项目的 data.js（同步给所有访问者作为默认数据）
    el.btnExportDataJs.addEventListener('click', () => {
      const mergedTraits = {};
      Object.values(CFG.traits).forEach((t) => {
        mergedTraits[t.id] = {
          ...t,
          tiers: getTraitTiers(t.id)
        };
      });

      const mergedPieces = CFG.pieces.map((p) => ({
        ...p,
        image: state.customImages[`piece:${p.id}`] || p.image,
        ranges: getPieceRanges(p.id)
      }));

      const mergedEquipment = state.equipmentList.map((eq) => ({
        ...eq,
        image: state.customImages[`equip:${eq.id}`] || eq.image
      }));

      const nextConfig = {
        traits: mergedTraits,
        pieces: mergedPieces,
        equipment: mergedEquipment,
        directions: CFG.directions,
        rangeTemplates: CFG.rangeTemplates,
        boardTemplates: CFG.boardTemplates
      };

      const content = `/** 卫戍协议盟约、干员与装备配置（导出时间：${new Date().toLocaleString('zh-CN')}） */\nwindow.GAME_CONFIG = ${JSON.stringify(nextConfig, null, 2)};\n`;
      const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'data.js';
      a.click();
      URL.revokeObjectURL(url);
      showToast('已导出 data.js，覆盖本地文件并 git push 即可同步给所有人');
    });

    el.btnImportJson.addEventListener('click', () => el.fileImportInput.click());
    el.fileImportInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!Array.isArray(data.grid) || !data.rows || !data.cols) throw new Error();
          state.rows = data.rows;
          state.cols = data.cols;
          state.grid = data.grid;
          state.placedPieces = data.placedPieces || {};
          if (data.customPieceRanges) {
            state.customPieceRanges = data.customPieceRanges;
            saveStorage(STORAGE_RANGES_KEY, state.customPieceRanges);
          }
          if (Array.isArray(data.equipmentList) && data.equipmentList.length > 0) {
            state.equipmentList = data.equipmentList;
            saveStorage(STORAGE_EQUIP_KEY, state.equipmentList);
          }
          if (data.customTiers) {
            state.customTiers = data.customTiers;
            saveStorage(STORAGE_TIERS_KEY, state.customTiers);
          }
          state.selectedCellKey = null;
          el.inputRows.value = state.rows;
          el.inputCols.value = state.cols;
          pruneInvalidPieces();
          renderAll();
          showToast('导入成功');
        } catch {
          showToast('JSON 格式无效，导入失败');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  function init() {
    state.savedBoards = loadStorage(STORAGE_BOARDS_KEY, []);
    state.savedFormations = loadStorage(STORAGE_FORMATIONS_KEY, []);
    state.favoritePieceIds = loadStorage(STORAGE_FAVS_KEY, []);
    state.bannedTraits = loadStorage(STORAGE_BANNED_KEY, []);
    state.customImages = loadStorage(STORAGE_IMAGES_KEY, {});
    state.customPieceRanges = loadStorage(STORAGE_RANGES_KEY, {});
    state.customTiers = loadStorage(STORAGE_TIERS_KEY, {});

    const savedEquip = loadStorage(STORAGE_EQUIP_KEY, null);
    state.equipmentList = (Array.isArray(savedEquip) && savedEquip.length > 0)
      ? savedEquip
      : JSON.parse(JSON.stringify(CFG.equipment || []));

    const savedLayout = loadStorage(STORAGE_LAYOUT_KEY, null);
    if (savedLayout) {
      state.layout = { ...state.layout, ...savedLayout };
      state.layout.leftWidth = Math.max(200, state.layout.leftWidth);
      state.layout.rightWidth = Math.max(195, state.layout.rightWidth);
      if (savedLayout.maxPieces === 8 || savedLayout.maxPieces === 9) {
        state.maxPieces = savedLayout.maxPieces;
      }
    }
    el.btnCap8.classList.toggle('active', state.maxPieces === 8);
    el.btnCap9.classList.toggle('active', state.maxPieces === 9);

    bindEvents();
    setupPanelResizers();
    applyLayout();
    applyBoardTemplate(CFG.boardTemplates[0], true);
    setMode('deploy');
    fitBoardToViewport();
    window.addEventListener('resize', fitBoardToViewport);
  }

  init();
})();
