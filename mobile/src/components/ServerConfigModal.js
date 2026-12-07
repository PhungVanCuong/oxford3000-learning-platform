import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BaseModal from './BaseModal';
import { useTheme } from '../context/ThemeContext';
import { getApiBaseUrl, resolveDefaultApiBaseUrl, setApiBaseUrlOverride } from '../config/api';
import { checkBackendHealth } from '../services/apiClient';
import { useToast } from '../hooks/useToast';

export default function ServerConfigModal({ visible, onClose, onSaved }) {
  const { colors } = useTheme();
  const toast = useToast();

  const [urlInput, setUrlInput] = useState(getApiBaseUrl());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (visible) {
      setUrlInput(getApiBaseUrl());
      setTestResult(null);
    }
  }, [visible]);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    const cleaned = urlInput.trim();
    const normalized = /^https?:\/\//i.test(cleaned) ? cleaned : `http://${cleaned}`;
    const res = await checkBackendHealth(normalized);
    setTestResult(res);
    setTesting(false);
  };

  const handleSave = async () => {
    const updated = await setApiBaseUrlOverride(urlInput.trim());
    toast.success(`Đã cập nhật Server API: ${updated}`, 'Cấu hình LAN');
    if (typeof onSaved === 'function') onSaved(updated);
    if (typeof onClose === 'function') onClose();
  };

  const handleResetDefault = async () => {
    await setApiBaseUrlOverride('');
    const defUrl = resolveDefaultApiBaseUrl();
    setUrlInput(defUrl);
    setTestResult(null);
    toast.info(`Đã khôi phục mặc định: ${defUrl}`);
  };

  return (
    <BaseModal
      visible={visible}
      onClose={onClose}
      title="Cấu hình Server API LAN / Tunnel"
      subtitle="Đổi nóng địa chỉ Backend Laravel nếu IP Wi-Fi máy tính thay đổi"
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>Địa chỉ Backend API (VD: http://192.168.1.15:8000)</Text>
      <TextInput
        value={urlInput}
        onChangeText={setUrlInput}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        placeholder="http://192.168.1.x:8000"
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: colors.bgSurface,
            borderColor: colors.border,
            color: colors.textPrimary,
          },
        ]}
      />

      {testResult ? (
        <View
          style={[
            styles.statusBox,
            {
              backgroundColor: testResult.ok ? colors.accentSoft : colors.dangerSoft,
              borderColor: testResult.ok ? colors.accentBorder : colors.dangerBorder,
            },
          ]}
        >
          <Ionicons
            name={testResult.ok ? 'checkmark-circle' : 'alert-circle'}
            size={18}
            color={testResult.ok ? colors.accentLight : colors.danger}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 12.5,
              fontWeight: '600',
              color: testResult.ok ? colors.accentLight : colors.danger,
            }}
          >
            {testResult.ok
              ? `Kết nối thành công tới OxVocab API (${testResult.latencyMs} ms)`
              : `Chưa kết nối được (${testResult.error}). Hãy bật start.bat trên PC và chung Wi-Fi.`}
          </Text>
        </View>
      ) : null}

      <View style={styles.btnRow}>
        <TouchableOpacity
          onPress={handleTest}
          disabled={testing}
          style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
        >
          {testing ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Ionicons name="pulse-outline" size={16} color={colors.accentLight} />
          )}
          <Text style={[styles.secondaryText, { color: colors.textPrimary }]}>Kiểm tra</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleResetDefault}
          style={[styles.secondaryBtn, { borderColor: colors.border, backgroundColor: colors.bgSurface }]}
        >
          <Ionicons name="refresh-outline" size={16} color={colors.textSecondary} />
          <Text style={[styles.secondaryText, { color: colors.textSecondary }]}>Mặc định</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={handleSave}
        style={[styles.saveBtn, { backgroundColor: colors.accent }]}
        activeOpacity={0.85}
      >
        <Ionicons name="save-outline" size={17} color="#FFFFFF" />
        <Text style={styles.saveText}>Lưu cấu hình Server</Text>
      </TouchableOpacity>
    </BaseModal>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
