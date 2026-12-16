<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { state, t } from '../i18n';
import { getAllBuildings, initMeta, getProvinceMeta, loadProvinces, getCacheStats } from '../services/data';
import { eras, getEraById, getEraName, getEarliestDynasty } from '../config';
import { checkAnswer, sanitizeClueText, getDisplayName } from '../utils';
import type { Building } from '../types';

const LEVELS = [
  '炼气一层', '炼气二层', '炼气三层', '炼气四层', '炼气五层', '炼气六层', '炼气七层', '炼气八层', '炼气九层', '炼气十层',
  '炼气十一层', '炼气十二层', '炼气十三层',
  '筑基初期', '筑基中期', '筑基后期', '筑基巅峰',
  '结丹初期', '结丹中期', '结丹后期', '结丹巅峰',
  '元婴初期', '元婴中期', '元婴后期', '元婴巅峰',
  '化神初期', '化神中期', '化神后期', '化神巅峰',
  '炼虚初期', '炼虚中期', '炼虚后期', '炼虚巅峰',
  '合体初期', '合体中期', '合体后期', '合体巅峰',
  '大乘初期', '大乘中期', '大乘后期', '大乘巅峰',
  '渡劫期',
  '真仙初期', '真仙中期', '真仙后期', '真仙巅峰',
  '金仙初期', '金仙中期', '金仙后期', '金仙巅峰',
  '太乙仙初期', '太乙仙中期', '太乙仙后期', '太乙仙巅峰',
  '大罗仙初期', '大罗仙中期', '大罗仙后期', '大罗仙巅峰',
  '大罗仙圆满',
  '道祖',
];

const STORAGE_KEY = 'guobao_quiz_v1';

const CLUE_STAGES = [
  { key: 'architecture', label: t('quiz.clueStageArch'), icon: '🏗️' },
  { key: 'description', label: t('quiz.clueStageDesc'), icon: '✨' },
  { key: 'features', label: t('quiz.clueStageFeat'), icon: '💎' },
  { key: 'history', label: t('quiz.clueStageHist'), icon: '📜' },
  { key: 'location', label: t('quiz.clueStageLoc'), icon: '📍' },
  { key: 'era', label: t('quiz.clueStageEra'), icon: '📅' },
];

const currentBuilding = ref<Building | null>(null);
const clueIndex = ref(0);
const quizFinished = ref(false);
const userLevel = ref(0);
const score = ref(0);
const totalAttempts = ref(0);
const usedBuildingKeys = ref<Set<string>>(new Set());
const filterProvince = ref('all');
const filterEra = ref('all');
const answer = ref('');
const resultType = ref<'correct' | 'wrong' | 'reveal' | 'skip' | null>(null);
const wrongAnswer = ref('');
const loading = ref(true);

const eraOptions = computed(() => eras.filter((e) => e.timeline !== false));
const provinceOptions = computed(() => getProvinceMeta()?.provinces || []);

const levelName = computed(() => LEVELS[Math.min(userLevel.value, LEVELS.length - 1)]);
const levelProgress = computed(() => userLevel.value < LEVELS.length - 1 ? `${userLevel.value + 1}/${LEVELS.length}` : 'MAX');
const accuracy = computed(() => totalAttempts.value > 0 ? Math.round((score.value / totalAttempts.value) * 100) : 0);
const remainingClues = computed(() => CLUE_STAGES.length - clueIndex.value - 1);

const allClues = computed(() => {
  if (!currentBuilding.value) return [];
  return CLUE_STAGES.slice(0, clueIndex.value + 1).map((stage, i) => ({
    stage, index: i + 1,
    text: getClueText(stage.key, currentBuilding.value!),
    isNewest: i === clueIndex.value,
  }));
});

function getClueText(stageKey: string, building: Building): string {
  switch (stageKey) {
    case 'architecture': return sanitizeClueText(building.arch || t('quiz.noArch'), building, stageKey);
    case 'description': return sanitizeClueText(building.desc || t('quiz.noDesc'), building, stageKey);
    case 'features': return sanitizeClueText(building.feat || t('quiz.noFeat'), building, stageKey);
    case 'history': return sanitizeClueText(building.hist || t('quiz.noHist'), building, stageKey);
    case 'location': return sanitizeClueText(`${building.p || ''} ${building.cn || ''} ${building.dn || ''}`.trim() || t('quiz.noLoc'), building, stageKey);
    case 'era': return `${t('quiz.era')}：${building.e || t('quiz.noEra')} · ${(building.g || []).join(' · ') || t('quiz.noTags')}`;
    default: return '';
  }
}

function getCandidateBuildings(): Building[] {
  return getAllBuildings().filter((b) => {
    if (!b.arch && !b.desc && !b.feat && !b.hist) return false;
    if (filterProvince.value !== 'all' && b.pid !== filterProvince.value) return false;
    if (filterEra.value !== 'all') {
      const eraId = getEarliestDynasty(b.e);
      if (eraId !== filterEra.value) return false;
    }
    return true;
  });
}

function pickRandomBuilding(): Building | null {
  const candidates = getCandidateBuildings();
  if (candidates.length === 0) return null;
  const available = candidates.filter((b) => !usedBuildingKeys.value.has(`${b.pid}_${b.d}_${b.n}`));
  if (available.length === 0) {
    usedBuildingKeys.value.clear();
    saveState();
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  return available[Math.floor(Math.random() * available.length)];
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      userLevel: userLevel.value, score: score.value, totalAttempts: totalAttempts.value,
      usedBuildingKeys: [...usedBuildingKeys.value], filterProvince: filterProvince.value,
      filterEra: filterEra.value, clueIndex: clueIndex.value, quizFinished: quizFinished.value,
    }));
  } catch { /* */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      userLevel.value = s.userLevel || 0;
      score.value = s.score || 0;
      totalAttempts.value = s.totalAttempts || 0;
      usedBuildingKeys.value = new Set(s.usedBuildingKeys || []);
      filterProvince.value = s.filterProvince || 'all';
      filterEra.value = s.filterEra || 'all';
      clueIndex.value = s.clueIndex || 0;
      quizFinished.value = s.quizFinished === true;
    }
  } catch { /* */ }
}

function startRound() {
  resultType.value = null;
  wrongAnswer.value = '';
  answer.value = '';
  clueIndex.value = 0;
  quizFinished.value = false;
  currentBuilding.value = pickRandomBuilding();
  saveState();
  loading.value = false;
}

function markCompleted() {
  if (!currentBuilding.value) return;
  usedBuildingKeys.value.add(`${currentBuilding.value.pid}_${currentBuilding.value.d}_${currentBuilding.value.n}`);
  if (usedBuildingKeys.value.size > 500) {
    const arr = [...usedBuildingKeys.value];
    usedBuildingKeys.value = new Set(arr.slice(arr.length - 350));
  }
  totalAttempts.value++;
  quizFinished.value = true;
  saveState();
}

function handleSubmit() {
  if (!answer.value.trim() || !currentBuilding.value || quizFinished.value) return;
  totalAttempts.value++;
  const isCorrect = checkAnswer(answer.value, currentBuilding.value.n);
  if (isCorrect) {
    score.value++;
    if (userLevel.value < LEVELS.length - 1) userLevel.value++;
    resultType.value = 'correct';
    markCompleted();
  } else {
    if (userLevel.value > 0) userLevel.value--;
    wrongAnswer.value = answer.value;
    resultType.value = 'wrong';
    saveState();
  }
  answer.value = '';
}

function handleReveal() {
  if (!currentBuilding.value || quizFinished.value) return;
  if (userLevel.value > 0) userLevel.value--;
  resultType.value = 'reveal';
  markCompleted();
}

function handleSkip() {
  if (!currentBuilding.value || quizFinished.value) return;
  if (userLevel.value > 0) userLevel.value--;
  resultType.value = 'skip';
  markCompleted();
}

function nextRound() {
  startRound();
}

function applyFilters() {
  quizFinished.value = true;
  startRound();
}

function resetFilters() {
  filterProvince.value = 'all';
  filterEra.value = 'all';
  quizFinished.value = true;
  startRound();
}

function colorChars(ans: string, correctName: string) {
  const correctSet = new Set(correctName);
  return ans.split('').map((ch) => ({ ch, ok: correctSet.has(ch) }));
}

onMounted(async () => {
  await initMeta(state.lang);
  loadState();
  const provinceIds = getProvinceMeta()?.provinces?.map((p) => p.id) || [];
  if (getCacheStats().loaded === 0) {
    await loadProvinces(provinceIds, state.lang);
  }
  startRound();
});
</script>

<template>
  <div class="container">
    <div class="quiz-page">
      <div class="loading" v-if="loading">
        <div class="loading__icon">🔄</div>
        <div>{{ t('common.loading') }}</div>
      </div>
      <template v-else>
        <div class="quiz__status-bar">
          <div class="quiz__status-level">
            <span class="quiz__status-icon">⚡</span>
            <span>{{ t('quiz.realm') }}</span>
            <span class="quiz__status-value">{{ levelName }}</span>
            <span class="quiz__status-progress">{{ levelProgress }}</span>
          </div>
          <div class="quiz__status-stats">
            <span>🏆 {{ score }} {{ t('quiz.correct') }}</span>
            <span>📊 {{ accuracy }}% {{ t('quiz.accuracy') }}</span>
          </div>
        </div>

        <div class="quiz__filters">
          <select class="quiz__filter-select" v-model="filterProvince">
            <option value="all">🌏 {{ t('quiz.region') }}</option>
            <option v-for="p in provinceOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
          </select>
          <select class="quiz__filter-select" v-model="filterEra">
            <option value="all">📅 {{ t('quiz.era') }}</option>
            <option v-for="e in eraOptions" :key="e.id" :value="e.id">{{ e.name }}</option>
          </select>
          <button class="quiz__filter-apply" @click="applyFilters">{{ t('quiz.filter') }}</button>
        </div>

        <div class="empty-state" v-if="!currentBuilding">
          <div class="empty-state-icon">🏛️</div>
          <div class="empty-state-title">{{ t('quiz.noMatch') }}</div>
          <p>{{ getCandidateBuildings().length === 0 ? t('quiz.noMatchHint') : t('quiz.allAnswered') }}</p>
          <button class="quiz__btn quiz__btn--submit" style="margin-top: 0.75rem;" @click="resetFilters" v-if="getCandidateBuildings().length === 0">{{ t('quiz.resetFilter') }}</button>
        </div>

        <template v-else>
          <div class="quiz__clue-list">
            <div v-for="clue in allClues" :key="clue.index" class="quiz__clue-card" :class="{ 'quiz__clue-card--newest': clue.isNewest }">
              <div class="quiz__clue-content"><p>{{ clue.text }}</p></div>
            </div>
          </div>

          <div class="quiz__input-area">
            <button class="quiz__btn quiz__btn--hint" v-if="remainingClues > 0 && !quizFinished" @click="clueIndex++">
              💡 {{ t('quiz.hintDefault') }}
            </button>
            <div class="quiz__input-row" v-if="!quizFinished">
              <input type="text" class="quiz__input" v-model="answer" :placeholder="t('quiz.placeholder')" @keydown.enter="handleSubmit" autocomplete="off">
              <button class="quiz__btn quiz__btn--submit" @click="handleSubmit">{{ t('quiz.submit') }}</button>
            </div>
            <button class="quiz__btn quiz__btn--reveal" v-if="!quizFinished" @click="handleReveal">{{ t('quiz.reveal') }}</button>
            <button class="quiz__btn quiz__btn--skip" v-if="!quizFinished" @click="handleSkip">{{ t('quiz.skip') }}</button>
          </div>

          <div class="quiz__result" :class="'quiz__result--' + resultType" v-if="resultType">
            <template v-if="resultType === 'correct'">
              <div class="quiz__result-icon">✅</div>
              <div class="quiz__result-title">{{ t('quiz.correctTitle') }}</div>
              <div class="quiz__result-chars-row">
                <span v-for="(c, i) in colorChars(answer || '', currentBuilding.n)" :key="i" :class="c.ok ? 'char-correct' : 'char-wrong'">{{ c.ch }}</span>
              </div>
              <div class="quiz__result-answer">{{ t('quiz.revealed') }}：<strong>{{ currentBuilding.n }}</strong></div>
              <div class="quiz__result-detail">{{ currentBuilding.p }} · {{ currentBuilding.dn }} · {{ currentBuilding.e }}</div>
              <div class="quiz__result-level">{{ t('quiz.levelUp') }} <strong>{{ levelName }}</strong></div>
            </template>
            <template v-else-if="resultType === 'wrong'">
              <div class="quiz__result-icon">❌</div>
              <div class="quiz__result-title">{{ t('quiz.wrongTitle') }}</div>
              <div class="quiz__result-chars-hint">{{ t('quiz.charHint') }}</div>
              <div class="quiz__result-chars-row">
                <span v-for="(c, i) in colorChars(wrongAnswer, currentBuilding.n)" :key="i" :class="c.ok ? 'char-correct' : 'char-wrong'">{{ c.ch }}</span>
              </div>
              <div class="quiz__result-level">{{ t('quiz.levelDown') }} <strong>{{ levelName }}</strong></div>
            </template>
            <template v-else>
              <div class="quiz__result-icon">{{ resultType === 'reveal' ? '💡' : '⏭️' }}</div>
              <div class="quiz__result-title">{{ resultType === 'reveal' ? t('quiz.revealed') : t('quiz.skipped') }}</div>
              <div class="quiz__result-answer">{{ t('quiz.revealed') }}：<strong>{{ currentBuilding.n }}</strong></div>
              <div class="quiz__result-detail">{{ currentBuilding.p }} · {{ currentBuilding.dn }} · {{ currentBuilding.e }}</div>
              <div class="quiz__result-level">{{ t('quiz.levelDown') }} <strong>{{ levelName }}</strong></div>
            </template>
            <div class="quiz__result-actions">
              <button class="quiz__btn quiz__btn--outline" @click="nextRound">{{ t('quiz.continue') }}</button>
            </div>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>