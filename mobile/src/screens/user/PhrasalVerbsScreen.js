import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import KeyboardSafeScrollView from '../../components/KeyboardSafeScrollView';
import LearningNavHeader from '../../components/LearningNavHeader';
import FlashcardLearning from '../../components/FlashcardLearning';
import QuizEngine from '../../components/QuizEngine';
import apiClient from '../../services/apiClient';
import { normalizePhrasalVerb } from '../../utils/normalizers';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useToast } from '../../hooks/useToast';

export default function PhrasalVerbsScreen({ navigation }) {
  const { colors } = useTheme();
  const { isAuthenticated, requireLogin } = useAuth();
  const { speakWord } = useSpeech();
  const toast = useToast();
  const scrollRef = useRef(null);

  const [phrases, setPhrases] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [tab, setTab] = useState('flashcard'); // 'flashcard' | 'list' | 'quiz'
  const [visibleCount, setVisibleCount] = useState(30);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [listRes, exRes] = await Promise.all([
        apiClient.get('/api/phrasal-verbs'),
        apiClient.get('/api/phrasal-verbs/exercises').catch(() => null),
      ]);
      const rawList =
        listRes.data?.data?.items ||
        listRes.data?.data?.phrases ||
        listRes.data?.data?.data ||
        listRes.data?.data ||
        [];
      setPhrases((Array.isArray(rawList) ? rawList : []).map((p, idx) => normalizePhrasalVerb(p, idx)).filter(Boolean));
      const rawEx = exRes?.data?.data?.exercises || exRes?.data?.data || [];
      setExercises(Array.isArray(rawEx) ? rawEx : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(() => {
    const set = new Set();
    phrases.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return ['all', ...Array.from(set).slice(0, 14)];
  }, [phrases]);

  const filteredPhrases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return phrases.filter((p) => {
      if (selectedCat !== 'all' && p.category !== selectedCat) return false;
      if (!q) return true;
      return (
        p.phrase.toLowerCase().includes(q) ||
        p.meaningVi.toLowerCase().includes(q) ||
        p.exampleEn.toLowerCase().includes(q)
      );
    });
  }, [phrases, search, selectedCat]);

  const handleStatusChange = async (item, _, nextStatus) => {
    if (!item?.id) return;
    if (!isAuthenticated) {
      requireLogin('Đăng nhập để lưu tiến độ Cụm động từ.');
      return;
    }
    const mapped = nextStatus === 'reset' ? 'unseen' : nextStatus;
    setPhrases((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: mapped } : p)));
    try {
      await apiClient.post('/api/phrasal-verbs/status', { phrase_id: item.id, status: mapped });
    } catch {}
  };

  return (
    <KeyboardSafeScrollView ref={scrollRef} style={[styles.root, { backgroundColor: colors.bgMain }]} contentContainerStyle={styles.content}>
      <LearningNavHeader
        badge="CỤM TỪ & THÀNH NGỮ"
        title="Phrasal Verbs & Collocations"
        subtitle={`${filteredPhrases.length} / ${phrases.length} cụm động từ giao tiếp bản xứ`}
        hideOnKeyboard={tab === 'flashcard'}
        onBack={() => navigation.goBack()}
      />

      {/* Tìm kiếm */}
      <View style={[styles.searchBox, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={(txt) => {
            setSearch(txt);
            setVisibleCount(30);
          }}
          placeholder="Tìm cụm động từ tiếng Anh hoặc nghĩa tiếng Việt..."
          placeholderTextColor={colors.textMuted}
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
      </View>

      {/* Bộ lọc danh mục */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catStrip}>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => {
              setSelectedCat(cat);
              setVisibleCount(30);
            }}
            style={[
              styles.catPill,
              {
                backgroundColor: selectedCat === cat ? colors.accent : colors.bgCard,
                borderColor: selectedCat === cat ? colors.accent : colors.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: selectedCat === cat ? '#FFFFFF' : colors.textPrimary }}>
              {cat === 'all' ? 'Tất cả' : cat}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={[styles.tabBar, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        {[
          { key: 'flashcard', label: 'Thẻ 3D' },
          { key: 'list', label: `Danh sách (${filteredPhrases.length})` },
          { key: 'quiz', label: 'Bài tập' },
        ].map((t) => (
          <TouchableOpacity
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[styles.tabBtn, { backgroundColor: tab === t.key ? colors.accent : 'transparent' }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: tab === t.key ? '#FFFFFF' : colors.textSecondary }}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 28 }} />
      ) : tab === 'flashcard' ? (
        <FlashcardLearning
          deckKey={`pv_${selectedCat}_${search.trim()}`}
          title={`Phrasal Verbs (${selectedCat === 'all' ? 'Tất cả' : selectedCat})`}
          words={filteredPhrases.slice(0, 60)}
          onStatusChange={handleStatusChange}
          onTypingFocus={() => scrollRef.current?.scrollForTyping?.()}
          onStartQuiz={() => setTab('quiz')}
        />
      ) : tab === 'list' ? (
        <View style={{ gap: 9 }}>
          {filteredPhrases.slice(0, visibleCount).map((p, idx) => (
            <View key={p.id || idx} style={[styles.phraseCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary }}>{p.phrase}</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.accentLight }}>{p.meaningVi}</Text>
                {p.exampleEn ? (
                  <Text style={{ fontSize: 12.5, color: colors.textSecondary, fontStyle: 'italic' }}>
                    "{p.exampleEn}"
                  </Text>
                ) : null}
                {p.exampleVi ? <Text style={{ fontSize: 12, color: colors.textMuted }}>→ {p.exampleVi}</Text> : null}
              </View>
              <TouchableOpacity
                onPress={() => speakWord(p.phrase, 'en-US')}
                style={[styles.speakMini, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}
              >
                <Ionicons name="volume-high" size={16} color={colors.info} />
              </TouchableOpacity>
            </View>
          ))}
          {visibleCount < filteredPhrases.length ? (
            <TouchableOpacity
              onPress={() => setVisibleCount((c) => c + 30)}
              style={[styles.loadMoreBtn, { backgroundColor: colors.bgCard, borderColor: colors.accent }]}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: colors.accentLight }}>
                Xem thêm ({filteredPhrases.length - visibleCount} cụm còn lại)
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : exercises.length > 0 ? (
        <QuizEngine
          questions={exercises.map((e, i) => ({
            id: e.id || `pv_${i}`,
            question: e.question || e.sentence_blank || e.phrase,
            options: e.options || [],
            correct_answer: e.correct_answer || e.answer,
            explanation: e.explanation || e.meaning_vi,
          }))}
          onFinish={(s) => toast.xp(`Hoàn thành Phrasal Verbs: ${s.score}/${s.total}!`, s.score * 5)}
        />
      ) : (
        <View style={[styles.emptyCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
          <Ionicons name="sparkles-outline" size={32} color={colors.accentLight} />
          <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: 8 }}>
            Hãy chuyển qua tab Thẻ 3D để ôn cụm từ trước nhé.
          </Text>
        </View>
      )}
    </KeyboardSafeScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 14, paddingBottom: 34, gap: 11 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13 },
  catStrip: { gap: 7, paddingVertical: 2 },
  catPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  tabBar: { flexDirection: 'row', borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  phraseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  speakMini: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreBtn: {
    borderRadius: 12,
    borderWidth: 1.2,
    paddingVertical: 11,
    alignItems: 'center',
  },
  emptyCard: { borderRadius: 18, borderWidth: 1, padding: 26, alignItems: 'center' },
});
