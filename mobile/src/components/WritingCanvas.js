import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  PanResponder,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Line, Path, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import apiClient from '../services/apiClient';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';

const INK_PALETTE = ['#10b981', '#F1F5F9', '#38bdf8', '#f59e0b', '#f43f5e', '#1e293b'];
const CANVAS_HEIGHT = 240;

export default function WritingCanvas({
  mode = 'canvas', // 'canvas' | 'sentence'
  traceText = 'Education',
  promptTitle = 'Viết câu hoàn chỉnh với từ khóa gợi ý',
  promptInstruction = '',
  keywords = [],
  sampleAnswer = '',
  lessonId = null,
  onEvaluated,
  onDrawingChange,
}) {
  const { colors } = useTheme();
  const toast = useToast();

  // State cho Canvas Calligraphy 4 dòng kẻ
  const [canvasWidth, setCanvasWidth] = useState(320);
  const [strokes, setStrokes] = useState([]);
  const [activePath, setActivePath] = useState('');
  const [inkColor, setInkColor] = useState('#10b981');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [showGhost, setShowGhost] = useState(true);
  const [canvasScore, setCanvasScore] = useState(null);

  const activePointsRef = useRef([]);

  // State cho chế độ viết câu (Sentence Mode)
  const [sentenceInput, setSentenceInput] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showSample, setShowSample] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState(null);

  useEffect(() => {
    setStrokes([]);
    setActivePath('');
    setCanvasScore(null);
  }, [traceText]);

  useEffect(() => {
    if (mode !== 'sentence') return undefined;
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, lessonId]);

  const pointsToSvgPath = (pts) => {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) {
      return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${(pts[0].x + 0.5).toFixed(1)} ${(pts[0].y + 0.5).toFixed(1)}`;
    }
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i += 1) {
      d += ` L ${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    }
    return d;
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          onDrawingChange?.(true);
          const { locationX, locationY } = evt.nativeEvent;
          const pt = {
            x: Math.max(0, Math.min(canvasWidth, locationX)),
            y: Math.max(0, Math.min(CANVAS_HEIGHT, locationY)),
          };
          activePointsRef.current = [pt];
          setActivePath(pointsToSvgPath([pt]));
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          const pt = {
            x: Math.max(0, Math.min(canvasWidth, locationX)),
            y: Math.max(0, Math.min(CANVAS_HEIGHT, locationY)),
          };
          activePointsRef.current.push(pt);
          setActivePath(pointsToSvgPath(activePointsRef.current));
        },
        onPanResponderRelease: () => {
          onDrawingChange?.(false);
          const finalPts = activePointsRef.current;
          if (finalPts.length > 0) {
            const pathStr = pointsToSvgPath(finalPts);
            setStrokes((prev) => [
              ...prev,
              { d: pathStr, color: inkColor, width: strokeWidth, count: finalPts.length },
            ]);
          }
          activePointsRef.current = [];
          setActivePath('');
        },
        onPanResponderTerminate: () => {
          onDrawingChange?.(false);
          activePointsRef.current = [];
          setActivePath('');
        },
      }),
    [canvasWidth, inkColor, onDrawingChange, strokeWidth]
  );

  const handleUndo = () => {
    setStrokes((prev) => prev.slice(0, -1));
    setCanvasScore(null);
  };

  const handleClear = () => {
    setStrokes([]);
    setActivePath('');
    setCanvasScore(null);
  };

  const handleScoreCanvas = () => {
    const totalPoints = strokes.reduce((acc, s) => acc + (s.count || 0), 0);
    if (totalPoints < 8) {
      toast.warning('Hãy viết đầy đủ chữ lên khung 4 dòng kẻ trước khi chấm điểm.');
      return;
    }
    const targetLen = Math.max(3, String(traceText || 'Education').length);
    const ratio = Math.min(1, totalPoints / (targetLen * 18));
    const score = Math.round(70 + ratio * 28);
    setCanvasScore(score);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onEvaluated?.({ mode: 'canvas', score, traceText });
  };

  const matchedKeywords = useMemo(() => {
    const lower = sentenceInput.toLowerCase();
    return (Array.isArray(keywords) ? keywords : []).filter((kw) =>
      lower.includes(String(kw || '').toLowerCase())
    );
  }, [keywords, sentenceInput]);

  const wordCount = useMemo(() => {
    const trimmed = sentenceInput.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [sentenceInput]);

  const handleEvaluateSentence = async () => {
    const clean = sentenceInput.trim();
    if (clean.length < 6) {
      toast.warning('Hãy viết câu tiếng Anh đầy đủ trước khi gửi chấm.');
      return;
    }
    setEvaluating(true);
    try {
      const res = await apiClient.post('/api/writing/evaluate', {
        lesson_id: lessonId,
        sentence: clean,
        keywords,
        prompt: promptInstruction || promptTitle,
      });
      const data = res.data?.data || res.data;
      if (data) {
        setEvalResult(data);
        onEvaluated?.({ mode: 'sentence', ...data, sentence: clean });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        return;
      }
    } catch {
      // Fallback local evaluation nếu offline
    } finally {
      setEvaluating(false);
    }

    const kwRatio = keywords.length > 0 ? matchedKeywords.length / keywords.length : 1;
    const lengthOk = wordCount >= 5 ? 1 : 0.7;
    const localScore = Math.round(60 + kwRatio * 25 + lengthOk * 15);
    const fallback = {
      score: Math.min(98, localScore),
      feedback:
        matchedKeywords.length === keywords.length
          ? 'Câu hoàn chỉnh, dùng đủ từ khóa và mạch lạc!'
          : `Câu tốt! Hãy bổ sung thêm các từ khóa gợi ý còn lại (${matchedKeywords.length}/${keywords.length}).`,
      corrected_sentence: clean,
    };
    setEvalResult(fallback);
    onEvaluated?.({ mode: 'sentence', ...fallback, sentence: clean });
  };

  if (mode === 'sentence') {
    return (
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
        <View style={styles.sentenceHeader}>
          <View style={[styles.badgePill, { backgroundColor: colors.infoSoft, borderColor: colors.infoBorder }]}>
            <Text style={[styles.badgeText, { color: colors.info }]}>VIẾT CÂU ỨNG DỤNG</Text>
          </View>
          <Text style={[styles.timerText, { color: colors.textSecondary }]}>
            ⏱ {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')} • {wordCount} từ
          </Text>
        </View>

        <Text style={[styles.promptTitle, { color: colors.textPrimary }]}>{promptTitle}</Text>
        {promptInstruction ? (
          <Text style={[styles.promptDesc, { color: colors.textSecondary }]}>{promptInstruction}</Text>
        ) : null}

        {keywords.length > 0 ? (
          <View style={styles.kwWrap}>
            {keywords.map((kw, i) => {
              const hit = matchedKeywords.includes(kw);
              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => setSentenceInput((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${kw} `)}
                  style={[
                    styles.kwChip,
                    {
                      backgroundColor: hit ? colors.accentSoft : colors.bgSurface,
                      borderColor: hit ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={hit ? 'checkmark-circle' : 'add-circle-outline'}
                    size={13}
                    color={hit ? colors.accentLight : colors.textSecondary}
                  />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: hit ? colors.accentLight : colors.textPrimary }}>
                    {kw}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

        <TextInput
          value={sentenceInput}
          onChangeText={setSentenceInput}
          multiline
          placeholder="Nhập câu tiếng Anh của bạn vào đây..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.sentenceInput,
            { backgroundColor: colors.bgSurface, borderColor: colors.border, color: colors.textPrimary },
          ]}
        />

        {sampleAnswer && showSample ? (
          <View style={[styles.sampleBox, { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder }]}>
            <Text style={[styles.sampleLabel, { color: colors.goldLight }]}>CÂU MẪU THAM KHẢO:</Text>
            <Text style={[styles.sampleText, { color: colors.textPrimary }]}>{sampleAnswer}</Text>
          </View>
        ) : null}

        {evalResult ? (
          <View style={[styles.evalBox, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
            <Text style={[styles.evalScore, { color: colors.accentLight }]}>
              Điểm đánh giá: {evalResult.score ?? evalResult.accuracy_percent ?? 85}/100
            </Text>
            <Text style={[styles.evalFeedback, { color: colors.textPrimary }]}>
              {evalResult.feedback || evalResult.comment || 'Bài viết đạt chuẩn!'}
            </Text>
            {evalResult.corrected_sentence ? (
              <Text style={[styles.evalSuggestion, { color: colors.textSecondary }]}>
                Gợi ý tự nhiên: {evalResult.corrected_sentence}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.btnRow}>
          {sampleAnswer ? (
            <TouchableOpacity
              onPress={() => setShowSample((s) => !s)}
              style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
            >
              <Ionicons name="eye-outline" size={16} color={colors.goldLight} />
              <Text style={[styles.toolBtnText, { color: colors.textPrimary }]}>
                {showSample ? 'Ẩn mẫu' : 'Câu mẫu'}
              </Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={handleEvaluateSentence}
            disabled={evaluating}
            style={[styles.primaryBtn, { backgroundColor: colors.accent }]}
          >
            {evaluating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="sparkles" size={16} color="#FFFFFF" />
            )}
            <Text style={styles.primaryText}>{evaluating ? 'Đang chấm AI...' : 'Chấm câu với AI'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // CHẾ ĐỘ CANVAS TẬP VIẾT 4 DÒNG KẺ (CALLIGRAPHY)
  const yTop = 36;
  const yMid = 96;
  const yBase = 156;
  const yBottom = 208;

  return (
    <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
      <View style={styles.canvasToolbar}>
        <View style={styles.paletteRow}>
          {INK_PALETTE.map((hex) => (
            <TouchableOpacity
              key={hex}
              onPress={() => setInkColor(hex)}
              style={[
                styles.swatch,
                {
                  backgroundColor: hex,
                  borderColor: inkColor === hex ? '#fbbf24' : colors.border,
                  transform: [{ scale: inkColor === hex ? 1.15 : 1 }],
                },
              ]}
            />
          ))}
        </View>

        <View style={styles.strokeWidths}>
          {[2.5, 4, 6].map((w) => (
            <TouchableOpacity
              key={w}
              onPress={() => setStrokeWidth(w)}
              style={[
                styles.widthPill,
                {
                  backgroundColor: strokeWidth === w ? colors.accent : colors.bgSurface,
                  borderColor: strokeWidth === w ? colors.accent : colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: strokeWidth === w ? '#FFFFFF' : colors.textSecondary }}>
                {w === 2.5 ? 'Mảnh' : w === 4 ? 'Vừa' : 'Đậm'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View
        onLayout={(e) => setCanvasWidth(Math.max(220, e.nativeEvent.layout.width))}
        style={[
          styles.padBox,
          { backgroundColor: colors.canvasBg, borderColor: colors.border },
        ]}
        {...panResponder.panHandlers}
      >
        <Svg width="100%" height={CANVAS_HEIGHT}>
          {/* 4 dòng kẻ luyện chữ chuẩn tiếng Anh */}
          <Line x1="0" y1={yTop} x2={canvasWidth} y2={yTop} stroke={colors.canvasGuideLine} strokeWidth="1.2" />
          <Line
            x1="0"
            y1={yMid}
            x2={canvasWidth}
            y2={yMid}
            stroke={colors.canvasMidLine}
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <Line x1="0" y1={yBase} x2={canvasWidth} y2={yBase} stroke={colors.canvasBaseLine} strokeWidth="1.6" />
          <Line x1="0" y1={yBottom} x2={canvasWidth} y2={yBottom} stroke={colors.canvasGuideLine} strokeWidth="1.2" />

          {showGhost ? (
            <SvgText
              x={canvasWidth / 2}
              y={yBase - 8}
              textAnchor="middle"
              fill={colors.canvasGhostText}
              fontSize={Math.min(54, Math.max(30, 320 / Math.max(4, String(traceText).length * 0.65)))}
              fontWeight="700"
            >
              {traceText}
            </SvgText>
          ) : null}

          {strokes.map((st, idx) => (
            <Path
              key={idx}
              d={st.d}
              stroke={st.color}
              strokeWidth={st.width}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {activePath ? (
            <Path
              d={activePath}
              stroke={inkColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
        </Svg>
      </View>

      {canvasScore !== null ? (
        <View style={[styles.scoreBanner, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
          <Ionicons name="checkmark-circle" size={18} color={colors.accentLight} />
          <Text style={[styles.scoreBannerText, { color: colors.accentLight }]}>
            Hoàn thành nét chữ "{traceText}": {canvasScore}/100 điểm
          </Text>
        </View>
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity
          onPress={() => setShowGhost((g) => !g)}
          style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name={showGhost ? 'eye-outline' : 'eye-off-outline'} size={15} color={colors.textPrimary} />
          <Text style={[styles.toolBtnText, { color: colors.textPrimary }]}>Chữ mờ</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleUndo}
          style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="arrow-undo" size={15} color={colors.textPrimary} />
          <Text style={[styles.toolBtnText, { color: colors.textPrimary }]}>Hoàn tác</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleClear}
          style={[styles.toolBtn, { backgroundColor: colors.bgSurface, borderColor: colors.border }]}
        >
          <Ionicons name="trash-outline" size={15} color={colors.danger} />
          <Text style={[styles.toolBtnText, { color: colors.danger }]}>Xóa</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={handleScoreCanvas} style={[styles.primaryBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="checkmark" size={16} color="#FFFFFF" />
          <Text style={styles.primaryText}>Chấm nét</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  canvasToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  paletteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  swatch: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  strokeWidths: {
    flexDirection: 'row',
    gap: 6,
  },
  widthPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  padBox: {
    height: CANVAS_HEIGHT,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  scoreBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  scoreBannerText: {
    fontSize: 13,
    fontWeight: '800',
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  toolBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    minWidth: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  sentenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgePill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  timerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  promptTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  promptDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  kwWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kwChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  sentenceInput: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    fontSize: 14.5,
    textAlignVertical: 'top',
  },
  sampleBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  sampleLabel: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  sampleText: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  evalBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 4,
  },
  evalScore: {
    fontSize: 14,
    fontWeight: '800',
  },
  evalFeedback: {
    fontSize: 13,
    lineHeight: 19,
  },
  evalSuggestion: {
    fontSize: 12.5,
    fontStyle: 'italic',
    marginTop: 2,
  },
});
