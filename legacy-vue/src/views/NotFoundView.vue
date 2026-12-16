<script setup lang="ts">
import { t } from '../i18n';
</script>

<template>
  <div class="container">
    <div class="empty-state">
      <div class="empty-state-icon">🏛️</div>
      <div class="empty-state-title">{{ t('common.pageNotFound') }}</div>
    </div>
  </div>
</template>