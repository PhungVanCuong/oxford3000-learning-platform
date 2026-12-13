import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

export function GrammarVisualSvg() {
  return (
    <View style={styles.visualWrap}>
      <Svg viewBox="0 0 480 300" width="100%" height="100%">
        <Defs>
          <LinearGradient id="oxBgGrammar" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#02201a" />
            <Stop offset="52%" stopColor="#064e3b" />
            <Stop offset="100%" stopColor="#0b3b32" />
          </LinearGradient>
          <RadialGradient id="oxGlowGold1" cx="72%" cy="28%" r="55%">
            <Stop offset="0%" stopColor="#fbbf24" stopOpacity="0.32" />
            <Stop offset="60%" stopColor="#10b981" stopOpacity="0.12" />
            <Stop offset="100%" stopColor="#02201a" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="oxGoldBar" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#fde68a" />
            <Stop offset="50%" stopColor="#fbbf24" />
            <Stop offset="100%" stopColor="#d97706" />
          </LinearGradient>
          <LinearGradient id="oxEmeraldCard" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#0f5142" />
            <Stop offset="100%" stopColor="#052e25" />
          </LinearGradient>
        </Defs>

        <Rect width="480" height="300" fill="url(#oxBgGrammar)" />
        <Rect width="480" height="300" fill="url(#oxGlowGold1)" />

        <G stroke="#34d399" strokeOpacity="0.12" strokeWidth="1">
          <Line x1="0" y1="60" x2="480" y2="60" />
          <Line x1="0" y1="120" x2="480" y2="120" />
          <Line x1="0" y1="180" x2="480" y2="180" />
          <Line x1="0" y1="240" x2="480" y2="240" />
          <Line x1="80" y1="0" x2="80" y2="300" />
          <Line x1="160" y1="0" x2="160" y2="300" />
          <Line x1="240" y1="0" x2="240" y2="300" />
          <Line x1="320" y1="0" x2="320" y2="300" />
          <Line x1="400" y1="0" x2="400" y2="300" />
        </G>

        <Rect x="28" y="24" width="174" height="28" rx="14" fill="#042f26" stroke="#fbbf24" strokeOpacity="0.65" strokeWidth="1.2" />
        <Circle cx="44" cy="38" r="4.5" fill="#fbbf24" />
        <SvgText x="56" y="42" fill="#fde68a" fontSize="11" fontWeight="800">
          GRAMMAR ARCHITECTURE
        </SvgText>

        <Rect x="28" y="68" width="268" height="136" rx="18" fill="url(#oxEmeraldCard)" stroke="#34d399" strokeOpacity="0.45" strokeWidth="1.5" />
        <SvgText x="46" y="94" fill="#6ee7b7" fontSize="11" fontWeight="700">
          CẤU TRÚC CÂU CHUẨN HỌC THUẬT
        </SvgText>

        <Rect x="46" y="110" width="64" height="44" rx="11" fill="#064e3b" stroke="#6ee7b7" strokeWidth="1.5" />
        <SvgText x="78" y="130" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="900">S</SvgText>
        <SvgText x="78" y="145" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="600">Subject</SvgText>

        <Path d="M112 132 L128 132" stroke="url(#oxGoldBar)" strokeWidth="2.5" strokeLinecap="round" />
        <Circle cx="120" cy="132" r="3" fill="#fbbf24" />

        <Rect x="130" y="110" width="64" height="44" rx="11" fill="url(#oxGoldBar)" />
        <SvgText x="162" y="130" textAnchor="middle" fill="#02201a" fontSize="16" fontWeight="900">V</SvgText>
        <SvgText x="162" y="145" textAnchor="middle" fill="#1e293b" fontSize="9.5" fontWeight="700">Verb/Tense</SvgText>

        <Path d="M196 132 L212 132" stroke="url(#oxGoldBar)" strokeWidth="2.5" strokeLinecap="round" />
        <Circle cx="204" cy="132" r="3" fill="#fbbf24" />

        <Rect x="214" y="110" width="64" height="44" rx="11" fill="#064e3b" stroke="#6ee7b7" strokeWidth="1.5" />
        <SvgText x="246" y="130" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="900">O</SvgText>
        <SvgText x="246" y="145" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="600">Object</SvgText>

        <Rect x="46" y="168" width="108" height="22" rx="11" fill="#03221c" stroke="#10b981" strokeOpacity="0.4" />
        <SvgText x="100" y="183" textAnchor="middle" fill="#d1fae5" fontSize="10" fontWeight="700">12 Thì Trọng Tâm</SvgText>
        <Rect x="162" y="168" width="116" height="22" rx="11" fill="#03221c" stroke="#fbbf24" strokeOpacity="0.45" />
        <SvgText x="220" y="183" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="700">Mệnh Đề & Đảo Ngữ</SvgText>

        <G translateX={314} translateY={44}>
          <Rect x="0" y="0" width="138" height="224" rx="18" fill="#03251e" fillOpacity="0.9" stroke="#fbbf24" strokeOpacity="0.4" strokeWidth="1.3" />
          <SvgText x="69" y="25" textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="800">
            6 BẬC CHUẨN CEFR
          </SvgText>

          <Rect x="16" y="38" width="106" height="24" rx="7" fill="url(#oxGoldBar)" />
          <SvgText x="26" y="54" fill="#02201a" fontSize="11" fontWeight="800">C2</SvgText>
          <SvgText x="114" y="54" textAnchor="end" fill="#02201a" fontSize="9.5" fontWeight="800">Mastery</SvgText>

          <Rect x="16" y="69" width="98" height="24" rx="7" fill="#f59e0b" />
          <SvgText x="26" y="85" fill="#02201a" fontSize="11" fontWeight="800">C1</SvgText>
          <SvgText x="106" y="85" textAnchor="end" fill="#02201a" fontSize="9.5" fontWeight="800">Advanced</SvgText>

          <Rect x="16" y="100" width="90" height="24" rx="7" fill="#10b981" />
          <SvgText x="26" y="116" fill="#02201a" fontSize="11" fontWeight="800">B2</SvgText>
          <SvgText x="100" y="116" textAnchor="end" fill="#02201a" fontSize="9" fontWeight="800">Upper-Int</SvgText>

          <Rect x="16" y="131" width="80" height="24" rx="7" fill="#059669" />
          <SvgText x="26" y="147" fill="#ffffff" fontSize="11" fontWeight="800">B1</SvgText>

          <Rect x="16" y="162" width="68" height="24" rx="7" fill="#047857" />
          <SvgText x="26" y="178" fill="#d1fae5" fontSize="11" fontWeight="800">A2</SvgText>

          <Rect x="16" y="193" width="56" height="22" rx="7" fill="#065f46" stroke="#34d399" strokeOpacity="0.5" />
          <SvgText x="26" y="208" fill="#a7f3d0" fontSize="11" fontWeight="800">A1</SvgText>
        </G>

        <Rect x="28" y="220" width="268" height="48" rx="14" fill="#03221c" stroke="#34d399" strokeOpacity="0.35" />
        <Circle cx="54" cy="244" r="14" fill="url(#oxGoldBar)" />
        <Path d="M49 244 L53 248 L60 240" fill="none" stroke="#02201a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <SvgText x="78" y="241" fill="#ffffff" fontSize="12" fontWeight="800">Công thức + Ví dụ + Trắc nghiệm</SvgText>
        <SvgText x="78" y="256" fill="#a7f3d0" fontSize="10.5" fontWeight="600">Giải thích song ngữ dễ hiểu từng bước</SvgText>
      </Svg>
    </View>
  );
}

export function TopicVisualSvg() {
  return (
    <View style={styles.visualWrap}>
      <Svg viewBox="0 0 480 300" width="100%" height="100%">
        <Defs>
          <LinearGradient id="oxBgTopic" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#031e19" />
            <Stop offset="50%" stopColor="#065f46" />
            <Stop offset="100%" stopColor="#042f2e" />
          </LinearGradient>
          <RadialGradient id="oxGlowCenter" cx="50%" cy="52%" r="52%">
            <Stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
            <Stop offset="55%" stopColor="#10b981" stopOpacity="0.18" />
            <Stop offset="100%" stopColor="#031e19" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="oxGoldHub" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#fef08a" />
            <Stop offset="55%" stopColor="#f59e0b" />
            <Stop offset="100%" stopColor="#b45309" />
          </LinearGradient>
        </Defs>

        <Rect width="480" height="300" fill="url(#oxBgTopic)" />
        <Rect width="480" height="300" fill="url(#oxGlowCenter)" />

        <Ellipse cx="240" cy="156" rx="176" ry="92" fill="none" stroke="#6ee7b7" strokeOpacity="0.24" strokeWidth="1.3" strokeDasharray="5 5" />
        <Ellipse cx="240" cy="156" rx="118" ry="62" fill="none" stroke="#fbbf24" strokeOpacity="0.38" strokeWidth="1.4" />

        <Rect x="144" y="18" width="192" height="28" rx="14" fill="#03251f" stroke="#fbbf24" strokeOpacity="0.65" strokeWidth="1.2" />
        <SvgText x="240" y="36" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">
          THEMATIC LEXICON • IELTS
        </SvgText>

        <G stroke="#fbbf24" strokeOpacity="0.55" strokeWidth="1.8">
          <Line x1="185" y1="132" x2="122" y2="96" />
          <Line x1="295" y1="132" x2="358" y2="96" />
          <Line x1="185" y1="180" x2="122" y2="218" />
          <Line x1="295" y1="180" x2="358" y2="218" />
        </G>

        <Rect x="174" y="114" width="132" height="84" rx="22" fill="#032821" stroke="url(#oxGoldHub)" strokeWidth="2.5" />
        <Rect x="184" y="124" width="112" height="64" rx="16" fill="url(#oxGoldHub)" />
        <SvgText x="240" y="152" textAnchor="middle" fill="#02201a" fontSize="17" fontWeight="900">25 CHỦ ĐỀ</SvgText>
        <SvgText x="240" y="172" textAnchor="middle" fill="#1e293b" fontSize="10" fontWeight="800">250 CHẶNG THỰC CHIẾN</SvgText>

        <G translateX={26} translateY={62}>
          <Rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" strokeOpacity="0.6" strokeWidth="1.3" />
          <Circle cx="26" cy="29" r="14" fill="#10b981" fillOpacity="0.25" stroke="#6ee7b7" />
          <Path d="M18 28 L26 23 L34 28 L26 33 Z" fill="none" stroke="#fde68a" strokeWidth="1.6" />
          <SvgText x="48" y="26" fill="#ffffff" fontSize="11.5" fontWeight="800">Education</SvgText>
          <SvgText x="48" y="41" fill="#a7f3d0" fontSize="9.5" fontWeight="600">Giáo dục & Học thuật</SvgText>
        </G>

        <G translateX={326} translateY={62}>
          <Rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" strokeOpacity="0.6" strokeWidth="1.3" />
          <Circle cx="26" cy="29" r="14" fill="#fbbf24" fillOpacity="0.2" stroke="#fbbf24" />
          <Rect x="20" y="23" width="12" height="12" rx="2.5" fill="none" stroke="#fde68a" strokeWidth="1.7" />
          <SvgText x="48" y="26" fill="#ffffff" fontSize="11.5" fontWeight="800">Technology</SvgText>
          <SvgText x="48" y="41" fill="#fde68a" fontSize="9.5" fontWeight="600">Khoa học & AI</SvgText>
        </G>

        <G translateX={26} translateY={194}>
          <Rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" strokeOpacity="0.6" strokeWidth="1.3" />
          <Circle cx="26" cy="29" r="14" fill="#fbbf24" fillOpacity="0.2" stroke="#fbbf24" />
          <Rect x="19" y="25" width="14" height="10" rx="2" fill="none" stroke="#fde68a" strokeWidth="1.6" />
          <SvgText x="48" y="26" fill="#ffffff" fontSize="11.5" fontWeight="800">Work & Biz</SvgText>
          <SvgText x="48" y="41" fill="#fde68a" fontSize="9.5" fontWeight="600">Công sở & Kinh tế</SvgText>
        </G>

        <G translateX={326} translateY={194}>
          <Rect width="128" height="58" rx="14" fill="#05382e" stroke="#6ee7b7" strokeOpacity="0.6" strokeWidth="1.3" />
          <Circle cx="26" cy="29" r="14" fill="#10b981" fillOpacity="0.25" stroke="#6ee7b7" />
          <Circle cx="26" cy="29" r="7" fill="none" stroke="#6ee7b7" strokeWidth="1.5" />
          <SvgText x="48" y="26" fill="#ffffff" fontSize="11.5" fontWeight="800">Global Life</SvgText>
          <SvgText x="48" y="41" fill="#a7f3d0" fontSize="9.5" fontWeight="600">Đời sống & Xã hội</SvgText>
        </G>

        <Rect x="138" y="262" width="204" height="24" rx="12" fill="#02201a" stroke="#34d399" strokeOpacity="0.4" />
        <SvgText x="240" y="278" textAnchor="middle" fill="#d1fae5" fontSize="10" fontWeight="700">
          Collocations • Thẻ 3D • Quiz Mở Chặng
        </SvgText>
      </Svg>
    </View>
  );
}

export function CefrVisualSvg() {
  return (
    <View style={styles.visualWrap}>
      <Svg viewBox="0 0 480 300" width="100%" height="100%">
        <Defs>
          <LinearGradient id="oxBgCefr" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#021f1a" />
            <Stop offset="48%" stopColor="#064e3b" />
            <Stop offset="100%" stopColor="#0f3d33" />
          </LinearGradient>
          <RadialGradient id="oxGlowTopRight" cx="78%" cy="24%" r="52%">
            <Stop offset="0%" stopColor="#fde047" stopOpacity="0.36" />
            <Stop offset="60%" stopColor="#10b981" stopOpacity="0.14" />
            <Stop offset="100%" stopColor="#021f1a" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="oxCard3d" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#0d6e57" />
            <Stop offset="100%" stopColor="#043329" />
          </LinearGradient>
          <LinearGradient id="oxGoldCrown" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#fef08a" />
            <Stop offset="50%" stopColor="#fbbf24" />
            <Stop offset="100%" stopColor="#d97706" />
          </LinearGradient>
        </Defs>

        <Rect width="480" height="300" fill="url(#oxBgCefr)" />
        <Rect width="480" height="300" fill="url(#oxGlowTopRight)" />

        <Rect x="28" y="24" width="192" height="28" rx="14" fill="#03261f" stroke="#fbbf24" strokeOpacity="0.65" strokeWidth="1.2" />
        <Circle cx="44" cy="38" r="4.5" fill="#34d399" />
        <SvgText x="56" y="42" fill="#fde68a" fontSize="11" fontWeight="800">
          OXFORD 3000™ • CEFR TIERS
        </SvgText>

        <G translateX={28} translateY={70}>
          <Rect x="12" y="10" width="212" height="134" rx="18" fill="#021b16" fillOpacity="0.65" stroke="#fbbf24" strokeOpacity="0.3" />
          <Rect x="0" y="0" width="212" height="134" rx="18" fill="url(#oxCard3d)" stroke="#6ee7b7" strokeOpacity="0.65" strokeWidth="1.5" />
          <Rect x="16" y="16" width="54" height="20" rx="10" fill="url(#oxGoldCrown)" />
          <SvgText x="43" y="30" textAnchor="middle" fill="#02201a" fontSize="10" fontWeight="900">B2 • C1</SvgText>
          <SvgText x="194" y="30" textAnchor="end" fill="#a7f3d0" fontSize="10" fontWeight="700">3D CARD</SvgText>

          <SvgText x="16" y="64" fill="#ffffff" fontSize="22" fontWeight="900">resilient</SvgText>
          <SvgText x="16" y="84" fill="#fde68a" fontSize="12" fontWeight="700">/rɪˈzɪl.jənt/ • adj</SvgText>
          <SvgText x="16" y="108" fill="#d1fae5" fontSize="11.5" fontWeight="600">Kiên cường, phục hồi nhanh</SvgText>
        </G>

        <Path
          d="M262 232 C298 224, 314 196, 344 172 C374 148, 396 112, 428 66"
          fill="none"
          stroke="url(#oxGoldCrown)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        <G translateX={268} translateY={228}>
          <Circle r="16" fill="#065f46" stroke="#6ee7b7" strokeWidth="1.8" />
          <SvgText y="4" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">A1</SvgText>
        </G>
        <G translateX={302} translateY={202}>
          <Circle r="16" fill="#047857" stroke="#6ee7b7" strokeWidth="1.8" />
          <SvgText y="4" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">A2</SvgText>
        </G>
        <G translateX={336} translateY={172}>
          <Circle r="17" fill="#059669" stroke="#a7f3d0" strokeWidth="1.8" />
          <SvgText y="4" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="900">B1</SvgText>
        </G>
        <G translateX={368} translateY={138}>
          <Circle r="18" fill="#10b981" stroke="#fde68a" strokeWidth="2" />
          <SvgText y="4" textAnchor="middle" fill="#02201a" fontSize="12" fontWeight="900">B2</SvgText>
        </G>
        <G translateX={398} translateY={102}>
          <Circle r="19" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
          <SvgText y="4" textAnchor="middle" fill="#02201a" fontSize="12" fontWeight="900">C1</SvgText>
        </G>
        <G translateX={428} translateY={62}>
          <Circle r="22" fill="url(#oxGoldCrown)" stroke="#ffffff" strokeWidth="2.2" />
          <SvgText y="5" textAnchor="middle" fill="#02201a" fontSize="13" fontWeight="900">C2</SvgText>
        </G>

        <Rect x="28" y="226" width="212" height="46" rx="14" fill="#03241d" stroke="#34d399" strokeOpacity="0.4" />
        <SvgText x="44" y="246" fill="#fde68a" fontSize="12" fontWeight="800">4.922 Từ Cốt Lõi CEFR</SvgText>
        <SvgText x="44" y="262" fill="#a7f3d0" fontSize="10.5" fontWeight="600">Phát âm US • Luyện nói • Ôn SRS</SvgText>
      </Svg>
    </View>
  );
}

export default function HomeLearningVisual({ variant = 'grammar' }) {
  if (variant === 'topic') return <TopicVisualSvg />;
  if (variant === 'cefr') return <CefrVisualSvg />;
  return <GrammarVisualSvg />;
}

const styles = StyleSheet.create({
  visualWrap: {
    width: '100%',
    aspectRatio: 16 / 10,
    backgroundColor: '#02201a',
    overflow: 'hidden',
  },
});
